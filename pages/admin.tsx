import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, CalendarClock, LogOut, Save, Search } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/Tabs";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { Badge } from "../components/Badge";
import { Skeleton } from "../components/Skeleton";
import { Spinner } from "../components/Spinner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { OrderDetailDialog } from "../components/OrderDetailDialog";
import { AdminReviewsTab } from "../components/AdminReviewsTab";
import { AdminShowcaseTab } from "../components/AdminShowcaseTab";
import { useAdminOrders } from "../helpers/useAdminOrders";
import { usePublicSettings } from "../helpers/usePublicSettings";
import { useSaveSettings } from "../helpers/useSaveSettings";
import { useDebounce } from "../helpers/useDebounce";
import { useAuth } from "../helpers/useAuth";
import { orderStatus } from "../helpers/orderStatus";
import { pricing } from "../helpers/pricing";
import { toast } from "../helpers/toast";
import type { OrderStatus } from "../helpers/schema";
import styles from "./admin.module.css";

type Filter = "open" | "all" | OrderStatus;

const filters: { value: Filter; label: string }[] = [
  { value: "open", label: "Open orders" },
  { value: "all", label: "All orders" },
  ...[...orderStatus.flow, "cancelled" as OrderStatus].map((s) => ({ value: s as Filter, label: orderStatus.labels[s] })),
];

function daysUntil(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const today = new Date();
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return Math.round((target - t0) / 86400000);
}

function OrdersTab() {
  const [filter, setFilter] = useState<Filter>("open");
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search.trim(), 300);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data, isFetching, isError, error, refetch } = useAdminOrders({ status: filter, search: debounced || undefined });
  const selected = data?.orders.find((o) => o.id === selectedId) ?? null;
  const stats = data?.stats;

  const statCards = [
    { label: "Orders this week", value: stats ? String(stats.ordersThisWeek) : null },
    { label: "Open orders", value: stats ? String(stats.openOrders) : null },
    { label: "Waiting for deposit", value: stats ? String(stats.awaitingDeposit) : null, warn: (stats?.awaitingDeposit ?? 0) > 0 },
    { label: "Booked this month", value: stats ? pricing.formatRand(stats.receivedThisMonth) : null },
    { label: "Money received", value: stats ? pricing.formatRand(stats.receivedAllTime) : null, strong: true },
    { label: "Still owed to you", value: stats ? pricing.formatRand(stats.outstanding) : null },
  ];

  return (
    <>
      <div className={styles.stats}>
        {statCards.map((s) => (
          <div key={s.label} className={`${styles.stat} ${s.strong ? styles.statStrong : ""}`}>
            <span className={styles.statLabel}>{s.label}</span>
            {s.value === null ? (
              <Skeleton className={styles.statSkeleton} />
            ) : (
              <span className={`${styles.statValue} ${s.warn ? styles.statWarn : ""}`}>{s.value}</span>
            )}
          </div>
        ))}
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={16} aria-hidden="true" className={styles.searchIcon} />
          <Input
            aria-label="Search orders"
            placeholder="Search name, order number, phone or job"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <SelectTrigger aria-label="Filter orders" className={styles.filter}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {filters.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isFetching && data && <Spinner size="sm" aria-label="Refreshing" />}
      </div>

      {stats && stats.sources.length > 0 && (
        <div className={styles.sources}>
          <span className={styles.sourcesLabel}>Where orders came from (30 days):</span>
          {stats.sources.map((s) => (
            <span key={s.source} className={styles.sourceChip}>
              {s.source} <strong>{s.orders}</strong>
            </span>
          ))}
        </div>
      )}

      {isError && (
        <div className={styles.errorBox} role="alert">
          {error instanceof Error ? error.message : "Couldn't load orders."}
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}

      {!data && isFetching && (
        <div className={styles.list}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className={styles.rowSkeleton} />
          ))}
        </div>
      )}

      {data && data.orders.length === 0 && (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>{debounced ? "No orders match your search." : "No orders here yet."}</p>
          <p>
            Share your price list posts and WhatsApp Status to get your first clients. New orders appear here
            straight away.
          </p>
        </div>
      )}

      {data && data.orders.length > 0 && (
        <ul className={styles.list}>
          {data.orders.map((o) => {
            const owed = Math.max(o.total - o.amountPaid, 0);
            const dleft = o.closingDate ? daysUntil(o.closingDate) : null;
            const urgent = dleft !== null && dleft <= 2 && o.status !== "completed" && o.status !== "cancelled";
            return (
              <li key={o.id}>
                <button type="button" className={styles.row} onClick={() => setSelectedId(o.id)}>
                  <span className={styles.rowMain}>
                    <span className={styles.rowName}>{o.fullName}</span>
                    <span className={styles.rowMeta}>
                      <span className={styles.rowRef}>{o.reference}</span> · {pricing.getPackage(o.package).name}
                    </span>
                    <span className={styles.rowMeta}>
                      {o.targetJob}
                      {o.priceLines.some((l) => pricing.isExpressLine(l.label)) && <strong className={styles.rush}> · EXPRESS</strong>}
                    </span>
                  </span>
                  <span className={styles.rowSide}>
                    <Badge variant={orderStatus.badgeVariant[o.status]}>{orderStatus.labels[o.status]}</Badge>
                    {o.hasIntake && o.status !== "completed" && o.status !== "cancelled" && (
                      <span className={styles.intakeTag}>Details in</span>
                    )}
                    <span className={styles.rowMoney}>
                      {pricing.formatRand(o.total)}
                      {owed > 0 && o.status !== "cancelled" && <span className={styles.owed}> · owes {pricing.formatRand(owed)}</span>}
                    </span>
                    {o.closingDate && (
                      <span className={`${styles.closing} ${urgent ? styles.closingUrgent : ""}`}>
                        {urgent ? <AlertTriangle size={13} aria-hidden="true" /> : <CalendarClock size={13} aria-hidden="true" />}
                        {dleft !== null && dleft < 0
                          ? "Closed"
                          : dleft === 0
                            ? "Closes today"
                            : dleft === 1
                              ? "Closes tomorrow"
                              : `Closes in ${dleft} days`}
                      </span>
                    )}
                    <span className={styles.rowDate}>
                      {new Date(o.createdAt).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <OrderDetailDialog order={selected} onOpenChange={(open) => !open && setSelectedId(null)} />
    </>
  );
}

function SettingsTab() {
  const { data, isFetching, isError } = usePublicSettings();
  const save = useSaveSettings();
  const [values, setValues] = useState({
    whatsappNumber: "",
    businessEmail: "",
    bankName: "",
    accountHolder: "",
    accountNumber: "",
    branchCode: "",
    paymentLink: "",
    paymentLinkLabel: "",
    cashSendNumber: "",
  });

  useEffect(() => {
    if (data) setValues(data.settings);
  }, [data]);

  if (!data && isFetching) {
    return <Skeleton className={styles.settingsSkeleton} />;
  }
  if (isError) {
    return <p className={styles.errorBox}>Couldn't load your settings. Refresh the page to try again.</p>;
  }

  const field = (key: keyof typeof values, label: string, hint?: string, type = "text") => (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <Input
        type={type}
        value={values[key]}
        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
      />
      {hint && <span className={styles.fieldHint}>{hint}</span>}
    </label>
  );

  return (
    <form
      className={styles.settings}
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(values, {
          onSuccess: () => toast.success("Settings saved"),
          onError: (err) => toast.error(err instanceof Error ? err.message : "Couldn't save"),
        });
      }}
    >
      <div className={styles.settingsCard}>
        <h2>Contact</h2>
        {field("whatsappNumber", "Business WhatsApp number", "Clients use this to send you their documents and proof of payment.", "tel")}
        {field("businessEmail", "Business email (optional)", undefined, "email")}
      </div>
      <div className={styles.settingsCard}>
        <h2>Bank details for EFT</h2>
        <p className={styles.fieldHint}>Shown to clients after they order, with their order number as the payment reference.</p>
        {field("bankName", "Bank", "e.g. Capitec, FNB, Standard Bank")}
        {field("accountHolder", "Account holder")}
        {field("accountNumber", "Account number")}
        {field("branchCode", "Branch code")}
      </div>
      <div className={styles.settingsCard}>
        <h2>Instant payments (optional)</h2>
        <p className={styles.fieldHint}>
          Paste a payment link from Ozow.ME, Yoco or Payfast so clients can pay instantly by Instant EFT or card. A "Pay now" button then
          appears next to your bank details.
        </p>
        {field("paymentLink", "Payment link", "Starts with https://", "url")}
        {field("paymentLinkLabel", "Button text (optional)", "e.g. Pay now with Instant EFT or card")}
        {field("cashSendNumber", "Cash-send cellphone number (optional)", "For clients without a bank app: they can send cash to this number with their bank's cash-send service.", "tel")}
      </div>
      <Button type="submit" shape="pill" size="lg" disabled={save.isPending} className={styles.saveBtn}>
        {save.isPending ? <Spinner size="sm" /> : <Save size={16} aria-hidden="true" />} Save settings
      </Button>
    </form>
  );
}

export default function AdminPage() {
  const { authState, logout } = useAuth();
  const navigate = useNavigate();
  const { data: settingsData } = usePublicSettings();
  const missingWhatsapp = settingsData && !settingsData.settings.whatsappNumber;
  const missingBank = settingsData && !(settingsData.settings.bankName && settingsData.settings.accountNumber);
  const name = authState.type === "authenticated" ? authState.user.displayName : "";

  return (
    <div className={styles.page}>
      <Helmet>
        <title>Dashboard – Sebenza CV</title>
      </Helmet>
      <div className={styles.container}>
        <div className={styles.head}>
          <div>
            <h1 className={styles.title}>Dashboard</h1>
            {name && <p className={styles.muted}>Sawubona, {name.split(" ")[0]}.</p>}
          </div>
          <Button
            variant="ghost"
            onClick={async () => {
              await logout();
              navigate("/");
            }}
          >
            <LogOut size={16} aria-hidden="true" /> Log out
          </Button>
        </div>
        {(missingWhatsapp || missingBank) && (
          <div className={styles.setupBanner} role="status">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>
              {missingWhatsapp && "Add your WhatsApp number in Settings: all WhatsApp buttons on your website stay hidden until you do. "}
              {missingBank && "Add your bank details in Settings so clients can pay their deposit straight away."}
            </span>
          </div>
        )}
        <Tabs defaultValue="orders">
          <TabsList>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
            <TabsTrigger value="showcase">Before &amp; after</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>
          <TabsContent value="orders">
            <OrdersTab />
          </TabsContent>
          <TabsContent value="reviews">
            <AdminReviewsTab />
          </TabsContent>
          <TabsContent value="showcase">
            <AdminShowcaseTab />
          </TabsContent>
          <TabsContent value="settings">
            <SettingsTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}