"use client";

import { ArrowLeftOutlined, CalendarOutlined, CheckCircleFilled, EnvironmentOutlined, SearchOutlined } from "@ant-design/icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Card, DatePicker, Flex, Input, Progress, Skeleton, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { TrialPaymentNote, Note } from "@/components/Note";
import { CheckoutNotice } from "@/components/CheckoutNotice";
import { PlateInput, PlateView } from "@/components/PlateInput";
import { QrisPayment } from "@/components/QrisPayment";
import { cleanPlate, formatPlate, rupiah, VEHICLE_LABEL, VEHICLE_TYPES, type VehicleType } from "@/lib/format";
import { ticketOutcomeText } from "@/lib/outcome";
import { BRAND } from "@/lib/theme";
import { saveTicket, ticketHref } from "@/lib/tickets";
import { clearTicketOrder, loadTicketOrder, saveTicketOrder, type TicketOrder } from "@/lib/ticketOrder";
import { needsNewPayment } from "@/lib/topup";
import { newId } from "@/lib/uuid";

/** Karcis bisa dibeli untuk hari ini sampai 30 hari ke depan (backend tetap memvalidasi). */
const MAX_DAYS_AHEAD = 30;
/** Daftar lokasi yang ditampilkan sekaligus; sisanya lewat pencarian. */
const MAX_LOCATIONS_SHOWN = 30;

const VEHICLE_ICON: Record<VehicleType, string> = { motor: "🏍️", mobil: "🚗", truk_bus: "🚌" };

const STEPS = ["Lokasi", "Kendaraan", "Tanggal", "Plat nomor", "Periksa dan bayar"] as const;
type Step = 0 | 1 | 2 | 3 | 4;

type Location = { id: string; name: string; area_name: string; tenant_name: string };

/** Tombol pilihan besar (lokasi, kendaraan, tanggal). */
function Option({ selected, onClick, children }: { selected?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      style={{
        width: "100%",
        minHeight: 56,
        padding: "12px 16px",
        textAlign: "left",
        font: "inherit",
        color: BRAND.ink,
        background: selected ? BRAND.brandLight : "#fff",
        border: `2px solid ${selected ? BRAND.brand : BRAND.line}`,
        borderRadius: 10,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: 12,
      }}
    >
      <span style={{ flex: 1 }}>{children}</span>
      {selected && <CheckCircleFilled style={{ color: BRAND.brand, fontSize: 22 }} />}
    </button>
  );
}

/**
 * Beli karcis harian, satu pertanyaan per layar supaya mudah diikuti semua kalangan.
 * Lokasi bisa terisi otomatis dari QR yang ditempel di lokasi parkir: `/karcis/beli?lokasi=<location_id>`.
 */
export function BuyTicketForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { message } = App.useApp();
  // Kunci idempoten: kirim ulang isi yang sama (mis. jaringan putus) menghasilkan karcis yang sama.
  const pending = useRef<{ key: string; id: string } | null>(null);

  const [step, setStep] = useState<Step>(0);
  const [locationId, setLocationId] = useState<string | undefined>();
  const [vehicleType, setVehicleType] = useState<VehicleType | undefined>();
  const [useDate, setUseDate] = useState<Dayjs | undefined>();
  const [pickDate, setPickDate] = useState(false);
  const [plateRaw, setPlateRaw] = useState("");
  const [search, setSearch] = useState("");
  // Pembelian yang menunggu dibayar, termasuk yang tertinggal saat halaman dimuat ulang.
  const [order, setOrder] = useState<TicketOrder | null>(null);
  useEffect(() => setOrder(loadTicketOrder()), []);
  const date = useDate?.format("YYYY-MM-DD");
  const plate = cleanPlate(plateRaw);

  const locations = useQuery({
    queryKey: ["public-locations"],
    queryFn: () => unwrap(api.GET("/v1/public/locations")),
    staleTime: 5 * 60_000,
  });
  const items: Location[] = useMemo(() => locations.data?.items ?? [], [locations.data]);
  const location = items.find((l) => l.id === locationId);

  // Lokasi dari QR di lokasi parkir: langsung lompat ke pilihan kendaraan.
  const fromQr = params.get("lokasi");
  useEffect(() => {
    if (fromQr && !locationId && items.some((l) => l.id === fromQr)) {
      setLocationId(fromQr);
      setStep(1);
    }
  }, [fromQr, items, locationId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q ? items.filter((l) => `${l.name} ${l.area_name} ${l.tenant_name}`.toLowerCase().includes(q)) : items;
    return list.slice(0, MAX_LOCATIONS_SHOWN);
  }, [items, search]);

  // Nama lokasi bisa sama di dua pengelola dalam satu daerah: tambahkan nama pengelola.
  const dupNames = useMemo(() => {
    const seen = new Map<string, number>();
    for (const l of items) seen.set(`${l.area_name}|${l.name}`, (seen.get(`${l.area_name}|${l.name}`) ?? 0) + 1);
    return seen;
  }, [items]);
  const locationLabel = (l: Location) => ((dupNames.get(`${l.area_name}|${l.name}`) ?? 0) > 1 ? `${l.name} (${l.tenant_name})` : l.name);

  const quote = useQuery({
    queryKey: ["public-quote", locationId, vehicleType, date],
    queryFn: () =>
      unwrap(
        api.GET("/v1/public/tickets/quote", {
          params: { query: { location_id: locationId!, vehicle_type: vehicleType!, use_date: date! } },
        }),
      ),
    enabled: Boolean(locationId && vehicleType && date),
  });
  const q = quote.data;
  const accepted = q?.outcome === "accepted" && q.price !== undefined;

  function openTicket(r: Schemas["TicketIssueResult"], body: TicketOrder["body"]) {
    // Simpan karcisnya dulu, baru hapus pesanan: karcis yang sudah dibayar tidak boleh hilang.
    saveTicket({ qr: r.qr!, plate_no: r.plate_no ?? body.plate, use_date: r.use_date ?? body.use_date, area_name: r.area_name, vehicle_type: body.vehicle_type });
    clearTicketOrder();
    pending.current = null;
    router.push(ticketHref(r.qr!));
  }

  const buy = useMutation({
    mutationFn: async () => {
      const fields = { location_id: locationId!, plate, vehicle_type: vehicleType!, use_date: date! };
      const key = JSON.stringify(fields);
      if (pending.current?.key !== key) pending.current = { key, id: newId() };
      const body = { ...fields, ticket_id: pending.current.id };
      return { body, r: await unwrap(api.POST("/v1/public/tickets", { body })) };
    },
    onSuccess: ({ body, r }) => {
      if (r.outcome === "accepted" && r.qr) {
        openTicket(r, body);
        return;
      }
      if (r.outcome === "payment_pending" && r.payment_id && r.payment_qr_string) {
        const o: TicketOrder = {
          body,
          area_name: r.area_name,
          payment: {
            payment_id: r.payment_id,
            amount: r.price ?? 0,
            qr_string: r.payment_qr_string,
            qr_url: r.payment_qr_url,
            expires_at: r.payment_expires_at,
          },
        };
        saveTicketOrder(o);
        setOrder(o);
        return;
      }
      pending.current = null;
      message.error(ticketOutcomeText(r.outcome));
    },
    onError: (e) => {
      if (needsNewPayment(e)) pending.current = null;
      message.error(e.message);
    },
  });

  const next = () => setStep((s) => Math.min(4, s + 1) as Step);
  const back = () => setStep((s) => Math.max(0, s - 1) as Step);

  const today = dayjs().startOf("day");
  const tomorrow = today.add(1, "day");
  const isToday = useDate?.isSame(today, "day");
  const isTomorrow = useDate?.isSame(tomorrow, "day");

  const priceLine = q && (
    accepted ? (
      <Typography.Text>
        Harga karcis: <Typography.Text strong>{rupiah(q.price!)}</Typography.Text>
      </Typography.Text>
    ) : (
      <Alert type="warning" showIcon message={ticketOutcomeText(q.outcome)} />
    )
  );

  if (order) {
    return (
      <Flex vertical gap={16}>
        <PlateView plate={formatPlate(cleanPlate(order.body.plate))} />
        <Typography.Text style={{ textAlign: "center" }}>
          Karcis {VEHICLE_LABEL[order.body.vehicle_type]} · {dayjs(order.body.use_date).format("dddd, D MMMM YYYY")}
          {order.area_name ? ` · ${order.area_name}` : ""}
        </Typography.Text>
        <QrisPayment
          key={order.payment.payment_id}
          payment={order.payment}
          onRestart={() => {
            clearTicketOrder();
            pending.current = null;
            setOrder(null);
          }}
          onPaid={async () => {
            // Permintaan yang sama persis: server mengembalikan karcis yang sudah dibayar.
            const r = await unwrap(api.POST("/v1/public/tickets", { body: order.body }));
            if (r.outcome !== "accepted" || !r.qr) throw new Error("Karcis belum terbit. Coba lagi sebentar.");
            openTicket(r, order.body);
          }}
        />
      </Flex>
    );
  }

  return (
    <Flex vertical gap={16}>
      <div>
        <Typography.Text strong>
          Langkah {step + 1} dari {STEPS.length}: {STEPS[step]}
        </Typography.Text>
        <Progress percent={((step + 1) / STEPS.length) * 100} showInfo={false} strokeColor={BRAND.brand} />
      </div>

      {step === 0 && (
        <Flex vertical gap={12}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Di mana Anda parkir?
          </Typography.Title>
          <Typography.Text type="secondary">
            Daftar ini hanya berisi lokasi parkir yang dikelola Park-On.
          </Typography.Text>
          <Input
            prefix={<SearchOutlined />}
            placeholder="Ketik nama jalan atau lokasi"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            allowClear
          />
          {locations.isPending ? (
            <Skeleton active />
          ) : locations.isError ? (
            <Alert
              type="error"
              showIcon
              message={locations.error.message}
              action={<Button onClick={() => locations.refetch()}>Coba lagi</Button>}
            />
          ) : filtered.length === 0 ? (
            <Typography.Text type="secondary">Lokasi tidak ditemukan. Coba kata lain, atau tanyakan nama lokasi ke petugas.</Typography.Text>
          ) : (
            filtered.map((l) => (
              <Option
                key={l.id}
                selected={l.id === locationId}
                onClick={() => {
                  setLocationId(l.id);
                  next();
                }}
              >
                <Typography.Text strong style={{ display: "block" }}>
                  <EnvironmentOutlined /> {locationLabel(l)}
                </Typography.Text>
                <Typography.Text type="secondary">{l.area_name}</Typography.Text>
              </Option>
            ))
          )}
        </Flex>
      )}

      {step === 1 && (
        <Flex vertical gap={12}>
          {location && (
            <Typography.Text type="secondary">
              <EnvironmentOutlined /> {locationLabel(location)}, {location.area_name}{" "}
              <Button type="link" style={{ padding: 0, height: "auto" }} onClick={() => setStep(0)}>
                Ganti
              </Button>
            </Typography.Text>
          )}
          <Typography.Title level={4} style={{ margin: 0 }}>
            Kendaraan apa?
          </Typography.Title>
          {VEHICLE_TYPES.map((t) => (
            <Option
              key={t}
              selected={t === vehicleType}
              onClick={() => {
                setVehicleType(t);
                next();
              }}
            >
              <span style={{ fontSize: 28, marginRight: 12 }} aria-hidden>
                {VEHICLE_ICON[t]}
              </span>
              <Typography.Text strong style={{ fontSize: 20 }}>
                {VEHICLE_LABEL[t]}
              </Typography.Text>
            </Option>
          ))}
        </Flex>
      )}

      {step === 2 && (
        <Flex vertical gap={12}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Kapan dipakai?
          </Typography.Title>
          <Option
            selected={isToday}
            onClick={() => {
              setUseDate(today);
              setPickDate(false);
            }}
          >
            <Typography.Text strong style={{ fontSize: 18 }}>
              Hari ini
            </Typography.Text>{" "}
            <Typography.Text type="secondary">{today.format("dddd, D MMMM")}</Typography.Text>
          </Option>
          <Option
            selected={isTomorrow}
            onClick={() => {
              setUseDate(tomorrow);
              setPickDate(false);
            }}
          >
            <Typography.Text strong style={{ fontSize: 18 }}>
              Besok
            </Typography.Text>{" "}
            <Typography.Text type="secondary">{tomorrow.format("dddd, D MMMM")}</Typography.Text>
          </Option>
          <Option selected={pickDate || (!!useDate && !isToday && !isTomorrow)} onClick={() => setPickDate(true)}>
            <Typography.Text strong style={{ fontSize: 18 }}>
              <CalendarOutlined /> Tanggal lain
            </Typography.Text>
          </Option>
          {pickDate && (
            <DatePicker
              open
              style={{ width: "100%" }}
              format="dddd, D MMMM YYYY"
              allowClear={false}
              inputReadOnly
              value={useDate}
              onChange={(d) => {
                setUseDate(d ?? undefined);
                setPickDate(false);
              }}
              disabledDate={(d) => d.isBefore(today, "day") || d.isAfter(today.add(MAX_DAYS_AHEAD, "day"), "day")}
            />
          )}
          <Alert
            type="info"
            showIcon
            message={
              <>
                Karcis hanya berlaku di <b>lokasi parkir Park-On {q?.area_name ?? location?.area_name}</b>, di tanggal yang dipilih,
                pukul 00.00 sampai 23.59. Tidak berlaku di parkir yang bukan dikelola Park-On.
              </>
            }
          />
          {quote.isFetching && !q ? <Skeleton.Input active /> : priceLine}
          {quote.isError && <Alert type="error" showIcon message={quote.error.message} />}
          <Button type="primary" size="large" block disabled={!useDate || !accepted} onClick={next}>
            Lanjut
          </Button>
        </Flex>
      )}

      {step === 3 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (plate.length >= 3) next();
          }}
        >
          <Flex vertical gap={12}>
            <Typography.Title level={4} style={{ margin: 0 }}>
              <label htmlFor="plate">Ketik plat nomor kendaraan</label>
            </Typography.Title>
            <PlateInput id="plate" value={plateRaw} onChange={setPlateRaw} autoFocus />
            <Note style={{ marginTop: 0 }}>
              Contoh: N 1234 AB. Karcis hanya berlaku untuk plat ini dan tidak bisa diubah setelah dibayar.
            </Note>
            <Button type="primary" size="large" block htmlType="submit" disabled={plate.length < 3}>
              Lanjut
            </Button>
          </Flex>
        </form>
      )}

      {step === 4 && (
        <Flex vertical gap={12}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Periksa plat nomor
          </Typography.Title>
          <Typography.Text>Pastikan sama persis dengan plat kendaraan Anda. Salah plat, karcis ditolak petugas.</Typography.Text>
          <PlateView plate={formatPlate(plate)} />
          <Card size="small">
            <Flex vertical gap={4}>
              <Typography.Text>
                {vehicleType && `${VEHICLE_ICON[vehicleType]} ${VEHICLE_LABEL[vehicleType]}`} ·{" "}
                {useDate?.format("dddd, D MMMM YYYY")}
              </Typography.Text>
              {location && (
                <Typography.Text type="secondary">
                  <EnvironmentOutlined /> {locationLabel(location)}. Karcis berlaku di lokasi Park-On {q?.area_name ?? location.area_name}.
                </Typography.Text>
              )}
              {priceLine}
            </Flex>
          </Card>
          <CheckoutNotice kind="ticket" />
          <Button type="primary" size="large" block loading={buy.isPending} disabled={!accepted} onClick={() => buy.mutate()}>
            {accepted ? `Plat benar, bayar ${rupiah(q.price!)}` : "Bayar"}
          </Button>
          <Button size="large" block onClick={() => setStep(3)}>
            Ubah plat
          </Button>
          <TrialPaymentNote />
        </Flex>
      )}

      {step > 0 && step !== 4 && (
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={back} style={{ alignSelf: "flex-start" }}>
          Sebelumnya
        </Button>
      )}
    </Flex>
  );
}
