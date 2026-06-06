"use client";

import {
  Check,
  ChevronDown,
  CreditCard,
  Heart,
  HeartHandshake,
  Loader2,
  Lock,
  PiggyBank,
  RefreshCcw,
  ShieldCheck
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

type DonationMode = "none" | "1" | "round" | "percent" | "custom";
type PaymentState = "ready" | "processing" | "paid";
type DonationReceipt = {
  amount: number;
  charity: typeof assignedCharity;
};

const money = new Intl.NumberFormat("es-AR", {
  currency: "ARS",
  maximumFractionDigits: 0,
  style: "currency"
});

const order = {
  store: "Casa Norte",
  product: "Remera boxy de algodon",
  variant: "Crudo / talle M",
  sku: "CN-RM-204",
  price: 28900,
  shipping: 1850,
  image:
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=640&q=80"
};

const charities = [
  {
    id: "nutrir",
    name: "Fundacion Nutrir",
    focus: "alimentacion infantil",
    impactText: "que un chico reciba una comida",
    needScore: 86
  },
  {
    id: "aula",
    name: "Aula Abierta",
    focus: "educacion",
    impactText: "que una clase tenga utiles",
    needScore: 61
  },
  {
    id: "refugio",
    name: "Red Refugio",
    focus: "emergencia habitacional",
    impactText: "que hoy alguien duerma en una cama",
    needScore: 92
  }
];

const assignedCharity = charities
  .slice()
  .sort((a, b) => b.needScore - a.needScore)[0];

function getDonationAmount(
  mode: DonationMode,
  customAmount: number,
  subtotal: number
) {
  if (mode === "none") {
    return 0;
  }

  if (mode === "round") {
    return Math.ceil(subtotal / 1000) * 1000 - subtotal;
  }

  if (mode === "percent") {
    return Math.round(subtotal * 0.01);
  }

  if (mode === "custom") {
    return Math.max(0, customAmount);
  }

  return Number(mode);
}

function DonationChip({
  active,
  label,
  detail,
  disabled = false,
  onClick
}: {
  active: boolean;
  label: string;
  detail?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={[
        "min-h-11 rounded-md border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6b52]/30 disabled:cursor-not-allowed disabled:opacity-60",
        active
          ? "border-[#2f6b52] bg-[#f0f7f2] text-[#19392d] shadow-[inset_0_0_0_1px_rgba(47,107,82,0.08)]"
          : "border-[#dedbd2] bg-white text-[#302e2a] hover:border-[#b7b2a6]"
      ].join(" ")}
    >
      <span className="block text-sm font-semibold leading-none">{label}</span>
      {detail ? (
        <span className="mt-1 block text-[11px] font-medium leading-none text-[#777268]">
          {detail}
        </span>
      ) : null}
    </button>
  );
}

function SummaryRow({
  label,
  value,
  muted = false
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div
      className={[
        "flex items-center justify-between gap-4 text-sm",
        muted ? "text-[#777268]" : "text-[#26231f]"
      ].join(" ")}
    >
      <span>{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}

function DonationSummaryRow({
  amount,
  charityFocus,
  charityName,
  impactText,
  isOpen,
  onToggle,
  showImpact,
  animate
}: {
  amount: string;
  charityFocus: string;
  charityName: string;
  impactText: string;
  isOpen: boolean;
  onToggle: () => void;
  showImpact: boolean;
  animate: boolean;
}) {
  return (
    <div
      aria-live={showImpact ? "polite" : "off"}
      className={[
        "donation-row relative overflow-hidden rounded-md px-2 py-2 transition",
        showImpact ? "bg-[#f7fbf8]" : "-mx-2",
        animate ? "donation-row-live" : ""
      ].join(" ")}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 text-sm text-[#26231f]">
        <span>Donacion</span>
        <span className="font-medium tabular-nums">{amount}</span>
        {showImpact ? (
          <div className="col-span-2 rounded-md border border-[#dfeadf] bg-white/85 px-2.5 py-2 text-xs font-medium leading-5 text-[#2f6b52] shadow-[0_8px_18px_rgba(47,107,82,0.06)]">
            <div className="flex min-w-0 items-center gap-2">
              {animate ? (
                <span
                  className="donation-bank-scene donation-bank-live relative inline-grid h-9 w-11 shrink-0 place-items-center overflow-visible"
                  aria-hidden
                >
                  <span className="donation-coin" />
                  <PiggyBank className="donation-bank-icon h-7 w-7" />
                  <span className="donation-heart-spark donation-heart-spark-one" />
                  <span className="donation-heart-spark donation-heart-spark-two" />
                </span>
              ) : (
                <span
                  className="donation-heartbeat-wrap inline-grid h-8 w-9 shrink-0 place-items-center"
                  aria-hidden
                >
                  <Heart
                    className="donation-heartbeat-icon h-4 w-4"
                    fill="currentColor"
                  />
                </span>
              )}
              <span className="min-w-0 flex-1 text-pretty">
                Ayudaste a {impactText}
              </span>
              <button
                type="button"
                aria-controls="donation-impact-detail"
                aria-expanded={isOpen}
                className="inline-flex shrink-0 items-center gap-1 rounded-sm px-1.5 py-1 text-[11px] font-semibold text-[#4d6b5b] transition hover:bg-[#eef7f1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6b52]/25"
                onClick={onToggle}
              >
                {isOpen ? "Ocultar" : "Detalle"}
                <ChevronDown
                  className={[
                    "h-3.5 w-3.5 transition",
                    isOpen ? "rotate-180" : ""
                  ].join(" ")}
                  aria-hidden
                />
              </button>
            </div>

            {isOpen ? (
              <div
                className="donation-detail-panel mt-2 grid gap-2 rounded-md bg-[#f7fbf8] p-3 text-[11px] leading-5 text-[#5f6b62] sm:grid-cols-2"
                id="donation-impact-detail"
              >
                <div>
                  <p className="font-semibold text-[#26382f]">Destino</p>
                  <p>{charityName}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#26382f]">Causa</p>
                  <p>{charityFocus}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#26382f]">Aporte</p>
                  <p>{amount}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#26382f]">Asignacion</p>
                  <p>Segun necesidad actual</p>
                </div>
                <button
                  type="button"
                  aria-controls="donation-impact-detail"
                  className="mt-1 justify-self-start rounded-sm px-1.5 py-1 text-[11px] font-semibold text-[#4d6b5b] transition hover:bg-[#eef7f1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6b52]/25 sm:col-span-2"
                  onClick={onToggle}
                >
                  Ocultar detalle
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FieldPreview({
  label,
  value,
  secondary
}: {
  label: string;
  value: string;
  secondary?: string;
}) {
  return (
    <div className="rounded-md border border-[#e7e3da] bg-white px-4 py-3">
      <p className="text-xs font-medium text-[#7b766d]">{label}</p>
      <p className="mt-1 text-sm font-semibold text-[#2b2925]">{value}</p>
      {secondary ? (
        <p className="mt-1 text-xs text-[#837e74]">{secondary}</p>
      ) : null}
    </div>
  );
}

export function DonationGatewayDemo() {
  const subtotal = order.price + order.shipping;
  const roundAmount = useMemo(
    () => getDonationAmount("round", 0, subtotal),
    [subtotal]
  );
  const percentAmount = useMemo(
    () => getDonationAmount("percent", 0, subtotal),
    [subtotal]
  );

  const [donationMode, setDonationMode] = useState<DonationMode>("round");
  const [customAmount, setCustomAmount] = useState(750);
  const [paymentState, setPaymentState] = useState<PaymentState>("ready");
  const [showCelebration, setShowCelebration] = useState(false);
  const [showDonationInfo, setShowDonationInfo] = useState(false);
  const [isDonationImpactOpen, setIsDonationImpactOpen] = useState(false);
  const [receipt, setReceipt] = useState<DonationReceipt | null>(null);
  const paymentTimer = useRef<number | null>(null);
  const celebrationTimer = useRef<number | null>(null);
  const donationSummaryRef = useRef<HTMLDivElement | null>(null);

  const donationAmount = getDonationAmount(
    donationMode,
    customAmount,
    subtotal
  );
  const total = subtotal + donationAmount;
  const locked = paymentState !== "ready";
  const receiptAmount = receipt?.amount ?? donationAmount;
  const receiptCharity = receipt?.charity ?? assignedCharity;

  function pay() {
    if (paymentTimer.current) {
      window.clearTimeout(paymentTimer.current);
    }
    if (celebrationTimer.current) {
      window.clearTimeout(celebrationTimer.current);
    }

    setPaymentState("processing");
    setShowCelebration(false);
    setShowDonationInfo(false);
    setIsDonationImpactOpen(false);

    paymentTimer.current = window.setTimeout(() => {
      setReceipt({
        amount: donationAmount,
        charity: assignedCharity
      });
      setPaymentState("paid");

      if (donationAmount > 0) {
        setShowCelebration(true);
        window.requestAnimationFrame(() => {
          const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches;

          donationSummaryRef.current?.scrollIntoView({
            behavior: reduceMotion ? "auto" : "smooth",
            block: "center",
            inline: "nearest"
          });
        });

        celebrationTimer.current = window.setTimeout(() => {
          setShowCelebration(false);
        }, 1500);
      }
    }, 900);
  }

  function reset() {
    if (paymentTimer.current) {
      window.clearTimeout(paymentTimer.current);
    }
    if (celebrationTimer.current) {
      window.clearTimeout(celebrationTimer.current);
    }

    setDonationMode("round");
    setCustomAmount(750);
    setPaymentState("ready");
    setShowCelebration(false);
    setShowDonationInfo(false);
    setIsDonationImpactOpen(false);
    setReceipt(null);
  }

  return (
    <main className="min-h-screen bg-[#fbfaf6] text-[#26231f]">
      <div className="mx-auto min-h-screen w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-4 border-b border-[#ebe7df] pb-4">
          <div>
            <p className="text-sm font-semibold text-[#26231f]">
              {order.store}
            </p>
            <p className="mt-1 text-xs text-[#827d73]">Checkout seguro</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#e5e1d8] bg-white px-2.5 py-2 text-xs font-medium text-[#6f6a61] sm:gap-2 sm:px-3">
              <ShieldCheck className="h-4 w-4 text-[#2f6b52]" aria-hidden />
              Vueltito
            </span>
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#dedbd2] bg-white px-3 text-xs font-semibold text-[#38342f] transition hover:border-[#b7b2a6] active:translate-y-px"
            >
              <RefreshCcw className="h-3.5 w-3.5" aria-hidden />
              Reiniciar
            </button>
          </div>
        </header>

        <section className="grid gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_410px] lg:gap-8 lg:py-8">
          <div className="order-2 min-w-0 lg:order-1">
            {paymentState !== "paid" ? (
              <div>
                <p className="text-sm font-medium text-[#7f7a70]">
                  Ya casi esta
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-[-0.01em] text-[#24211d]">
                  Finalizar compra
                </h1>
              </div>
            ) : null}

            <div
              className={[
                "grid gap-4",
                paymentState !== "paid" ? "mt-7" : ""
              ].join(" ")}
            >
              <section className="rounded-lg border border-[#e7e3da] bg-[#fffefa] p-5">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-base font-semibold">Contacto</h2>
                  <span className="text-xs font-medium text-[#827d73]">
                    editar
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <FieldPreview
                    label="Email"
                    value="francisco@mail.com"
                    secondary="Recibis comprobante y seguimiento"
                  />
                  <FieldPreview
                    label="Telefono"
                    value="+54 9 11 4821-3900"
                    secondary="Solo para entrega"
                  />
                </div>
              </section>

              <section className="rounded-lg border border-[#e7e3da] bg-[#fffefa] p-5">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-base font-semibold">Entrega</h2>
                  <span className="text-xs font-medium text-[#827d73]">
                    editar
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <FieldPreview
                    label="Direccion"
                    value="Honduras 4560"
                    secondary="Palermo, CABA"
                  />
                  <FieldPreview
                    label="Metodo"
                    value="Envio express"
                    secondary="Llega manana entre 10 y 14"
                  />
                </div>
              </section>

              <section className="rounded-lg border border-[#e7e3da] bg-[#fffefa] p-5">
                <h2 className="text-base font-semibold">Pago</h2>
                <div className="mt-4 rounded-md border border-[#d9e8f7] bg-[#f7fbff] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-md bg-[#e5f2ff] text-[#1478bd]">
                        <CreditCard className="h-5 w-5" aria-hidden />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">
                          Mercado Pago
                        </p>
                        <p className="mt-1 text-xs text-[#746f66]">
                          Pagas en una sola operacion
                        </p>
                      </div>
                    </div>
                    <Lock className="h-4 w-4 text-[#6b8faa]" aria-hidden />
                  </div>
                </div>
              </section>
            </div>
          </div>

          <aside className="order-1 lg:order-2 lg:sticky lg:top-5 lg:self-start">
            <div className="rounded-lg border border-[#e1ddd4] bg-white p-5 shadow-[0_18px_44px_rgba(49,43,34,0.07)]">
              <h2 className="text-base font-semibold">Resumen</h2>

              <div className="mt-5 flex gap-4">
                <div
                  aria-label="Remera cruda doblada sobre fondo neutro"
                  className="h-20 w-20 shrink-0 rounded-md bg-[#edeae2] bg-cover bg-center"
                  role="img"
                  style={{ backgroundImage: `url(${order.image})` }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#26231f]">
                    {order.product}
                  </p>
                  <p className="mt-1 text-xs text-[#827d73]">
                    {order.variant}
                  </p>
                  <p className="mt-3 text-sm font-semibold tabular-nums">
                    {money.format(order.price)}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-[#eeeae2] pt-5">
                <SummaryRow label="Producto" value={money.format(order.price)} />
                <SummaryRow
                  label="Envio"
                  value={money.format(order.shipping)}
                  muted
                />
              </div>

              <div className="mt-5 border-t border-[#eeeae2] pt-5">
                <div className="relative flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <HeartHandshake
                        className="h-4 w-4 text-[#2f6b52]"
                        aria-hidden
                      />
                      <p className="text-sm font-semibold">
                        Sumar donacion
                      </p>
                      <button
                        type="button"
                        aria-describedby="donation-recipient-tooltip"
                        aria-expanded={showDonationInfo}
                        className="rounded-sm px-1.5 py-0.5 text-[11px] font-semibold text-[#6d766f] underline decoration-[#b9c7be] underline-offset-2 transition hover:text-[#2f6b52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6b52]/25"
                        onBlur={() => setShowDonationInfo(false)}
                        onClick={(event) => {
                          if (event.detail === 0) {
                            setShowDonationInfo(true);
                            return;
                          }

                          setShowDonationInfo((isVisible) => !isVisible);
                        }}
                        onFocus={() => setShowDonationInfo(true)}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") {
                            setShowDonationInfo(false);
                          }
                        }}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setShowDonationInfo(true)}
                        onMouseLeave={() => setShowDonationInfo(false)}
                      >
                        ¿a quién?
                      </button>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[#777268]">
                      Opcional. Redondeo sugerido por Vueltito.
                    </p>
                  </div>
                  {showDonationInfo ? (
                    <div
                      className="absolute left-0 top-8 z-20 w-64 rounded-lg border border-[#dfe7df] bg-white p-3 text-left shadow-[0_16px_42px_rgba(49,43,34,0.12)] sm:left-7"
                      id="donation-recipient-tooltip"
                      role="tooltip"
                    >
                      <p className="text-sm font-semibold text-[#27352d]">
                        {assignedCharity.name}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#6d675f]">
                        {assignedCharity.focus}. Asignado segun necesidad
                        actual.
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <DonationChip
                    active={donationMode === "none"}
                    disabled={locked}
                    label="No"
                    onClick={() => setDonationMode("none")}
                  />
                  <DonationChip
                    active={donationMode === "1"}
                    disabled={locked}
                    label="$1"
                    detail="minimo"
                    onClick={() => setDonationMode("1")}
                  />
                  <DonationChip
                    active={donationMode === "round"}
                    disabled={locked}
                    label="Redondeo"
                    detail={money.format(roundAmount)}
                    onClick={() => setDonationMode("round")}
                  />
                  <DonationChip
                    active={donationMode === "percent"}
                    disabled={locked}
                    label="1%"
                    detail={money.format(percentAmount)}
                    onClick={() => setDonationMode("percent")}
                  />
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => setDonationMode("custom")}
                    className={[
                      "col-span-2 min-h-11 rounded-md border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f6b52]/30 disabled:cursor-not-allowed disabled:opacity-60",
                      donationMode === "custom"
                        ? "border-[#2f6b52] bg-[#eef7f1] text-[#19392d]"
                        : "border-[#dedbd2] bg-white text-[#302e2a] hover:border-[#b7b2a6]"
                    ].join(" ")}
                  >
                    <span className="block text-sm font-semibold leading-none">
                      Otro
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      disabled={locked}
                      value={customAmount}
                      onChange={(event) => {
                        setDonationMode("custom");
                        setCustomAmount(Number(event.target.value));
                      }}
                      className="mt-1 h-5 w-full rounded-sm bg-transparent text-[11px] font-medium text-[#777268] outline-none"
                    />
                  </button>
                </div>

                {donationAmount > 0 ? (
                  <div className="mt-3 rounded-md bg-[#f7faf7] px-3 py-2 text-xs leading-5 text-[#656f67]">
                    {money.format(donationAmount)} se separan para{" "}
                    {assignedCharity.focus}. Vueltito no cobra sobre esta
                    donacion.
                  </div>
                ) : null}
              </div>

              <div className="mt-5 space-y-3 border-t border-[#eeeae2] pt-5">
                <div ref={donationSummaryRef}>
                  <DonationSummaryRow
                    amount={money.format(receiptAmount)}
                    animate={showCelebration}
                    charityFocus={receiptCharity.focus}
                    charityName={receiptCharity.name}
                    impactText={receiptCharity.impactText}
                    isOpen={isDonationImpactOpen}
                    onToggle={() =>
                      setIsDonationImpactOpen((isOpen) => !isOpen)
                    }
                    showImpact={paymentState === "paid" && receiptAmount > 0}
                  />
                </div>
                <div className="flex items-end justify-between gap-4 pt-1">
                  <span className="text-base font-semibold">Total</span>
                  <span className="text-2xl font-semibold tabular-nums text-[#171713]">
                    {money.format(total)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={pay}
                disabled={locked}
                className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#159be8] px-4 text-sm font-semibold text-white transition hover:bg-[#0f8bd1] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-75"
              >
                {paymentState === "processing" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : paymentState === "paid" ? (
                  <Check className="h-4 w-4" aria-hidden />
                ) : (
                  <CreditCard className="h-4 w-4" aria-hidden />
                )}
                {paymentState === "paid"
                  ? "Pago aprobado"
                  : paymentState === "processing"
                    ? "Procesando"
                    : "Pagar con Mercado Pago"}
              </button>

              <p className="mt-3 text-center text-xs leading-5 text-[#827d73]">
                Pago unico. Vueltito separa y traza la donacion.
              </p>
            </div>
          </aside>
        </section>
      </div>

      <style>{`
        .donation-row-live {
          animation: donation-row-glow 900ms ease-out both;
        }

        @keyframes donation-row-glow {
          0% {
            background: #fffefa;
            box-shadow: 0 0 0 rgba(47, 107, 82, 0);
          }

          45% {
            background: #eef8f1;
            box-shadow: 0 10px 24px rgba(47, 107, 82, 0.1);
          }

          100% {
            background: #f7fbf8;
            box-shadow: 0 0 0 rgba(47, 107, 82, 0);
          }
        }

        .donation-bank-icon {
          color: #2f6b52;
          fill: #f7fbf8;
          position: relative;
          stroke-width: 1.9;
          transform-origin: 50% 80%;
          z-index: 3;
        }

        .donation-bank-live .donation-bank-icon {
          animation: donation-bank-bounce 820ms cubic-bezier(0.2, 0.9, 0.24, 1)
            230ms both;
        }

        .donation-coin {
          background: linear-gradient(180deg, #f2c96f, #d79a34);
          border: 1px solid rgba(122, 83, 24, 0.12);
          border-radius: 9999px;
          box-shadow: 0 2px 6px rgba(153, 101, 34, 0.22);
          height: 9px;
          left: calc(50% - 4.5px);
          opacity: 0;
          position: absolute;
          top: -4px;
          width: 9px;
          z-index: 1;
        }

        .donation-bank-live .donation-coin {
          animation: donation-coin-drop 980ms cubic-bezier(0.26, 0.88, 0.32, 1)
            both;
        }

        .donation-heart-spark {
          background: #d76f86;
          display: inline-block;
          height: 5px;
          opacity: 0;
          position: absolute;
          transform: rotate(-45deg);
          width: 5px;
        }

        .donation-heart-spark::before,
        .donation-heart-spark::after {
          background: #d76f86;
          border-radius: 9999px;
          content: "";
          height: 5px;
          position: absolute;
          width: 5px;
        }

        .donation-heart-spark::before {
          left: 0;
          top: -3px;
        }

        .donation-heart-spark::after {
          left: 3px;
          top: 0;
        }

        .donation-heart-spark-one {
          right: 2px;
          top: 2px;
        }

        .donation-heart-spark-two {
          bottom: 4px;
          left: 1px;
        }

        .donation-bank-live .donation-heart-spark {
          animation: donation-heart-spark 900ms ease-out 420ms both;
        }

        .donation-bank-live .donation-heart-spark-two {
          animation-delay: 560ms;
        }

        .donation-heartbeat-wrap {
          color: #d76f86;
          position: relative;
        }

        .donation-heartbeat-wrap::before {
          animation: donation-heart-ring 1800ms ease-out infinite;
          border: 1px solid rgba(215, 111, 134, 0.22);
          border-radius: 9999px;
          content: "";
          height: 24px;
          position: absolute;
          width: 24px;
        }

        .donation-heartbeat-icon {
          animation: donation-heartbeat 1500ms ease-in-out infinite;
          filter: drop-shadow(0 3px 8px rgba(215, 111, 134, 0.22));
          transform-origin: center;
        }

        .donation-detail-panel {
          animation: donation-detail-open 180ms ease-out both;
        }

        @keyframes donation-coin-drop {
          0% {
            opacity: 0;
            transform: translateY(-8px) scale(0.75);
          }

          35% {
            opacity: 1;
            transform: translateY(6px) scale(1);
          }

          70% {
            opacity: 1;
            transform: translateY(15px) scale(0.92);
          }

          100% {
            opacity: 0;
            transform: translateY(17px) scale(0.7);
          }
        }

        @keyframes donation-bank-bounce {
          0% {
            transform: translateY(0) scale(1);
          }

          35% {
            transform: translateY(1px) scale(0.96, 1.04);
          }

          70% {
            transform: translateY(-1px) scale(1.03, 0.98);
          }

          100% {
            transform: translateY(0) scale(1);
          }
        }

        @keyframes donation-heart-spark {
          0% {
            opacity: 0;
            transform: translateY(4px) scale(0.5) rotate(-45deg);
          }

          40% {
            opacity: 1;
            transform: translateY(-2px) scale(1) rotate(-45deg);
          }

          100% {
            opacity: 0;
            transform: translateY(-8px) scale(0.72) rotate(-45deg);
          }
        }

        @keyframes donation-heartbeat {
          0%,
          100% {
            transform: scale(1);
          }

          28% {
            transform: scale(1.14);
          }

          46% {
            transform: scale(0.98);
          }

          64% {
            transform: scale(1.08);
          }
        }

        @keyframes donation-heart-ring {
          0% {
            opacity: 0.28;
            transform: scale(0.72);
          }

          70% {
            opacity: 0;
            transform: scale(1.25);
          }

          100% {
            opacity: 0;
            transform: scale(1.25);
          }
        }

        @keyframes donation-detail-open {
          from {
            opacity: 0;
            transform: translateY(-3px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .donation-row-live,
          .donation-bank-live .donation-bank-icon,
          .donation-bank-live .donation-coin,
          .donation-bank-live .donation-heart-spark,
          .donation-heartbeat-icon,
          .donation-heartbeat-wrap::before,
          .donation-detail-panel {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}
