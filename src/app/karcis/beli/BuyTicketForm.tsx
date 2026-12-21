"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Card, DatePicker, Form, Input, Segmented, Select, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useRouter } from "next/navigation";
import { useMemo, useRef } from "react";
import { api, unwrap } from "@/api/client";
import { cleanPlate, rupiah, VEHICLE_LABEL, VEHICLE_TYPES, type VehicleType } from "@/lib/format";
import { ticketOutcomeText } from "@/lib/outcome";
import { saveTicket, ticketHref } from "@/lib/tickets";
import { newId } from "@/lib/uuid";

type Values = { location_id?: string; vehicle_type: VehicleType; use_date: Dayjs; plate?: string };

/** Karcis bisa dibeli untuk hari ini sampai 30 hari ke depan (backend tetap memvalidasi). */
const MAX_DAYS_AHEAD = 30;

export function BuyTicketForm() {
  const [form] = Form.useForm<Values>();
  const router = useRouter();
  const { message } = App.useApp();
  // Kunci idempoten: kirim ulang isi yang sama (mis. jaringan putus) menghasilkan karcis yang sama.
  const pending = useRef<{ key: string; id: string } | null>(null);

  const locationId = Form.useWatch("location_id", form);
  const vehicleType = Form.useWatch("vehicle_type", form);
  const useDate = Form.useWatch("use_date", form);
  const date = useDate?.format("YYYY-MM-DD");

  const locations = useQuery({
    queryKey: ["public-locations"],
    queryFn: () => unwrap(api.GET("/v1/public/locations")),
    staleTime: 5 * 60_000,
  });

  const options = useMemo(() => {
    const items = locations.data?.items ?? [];
    // Nama lokasi bisa sama di dua pengelola dalam satu daerah: tambahkan nama pengelola.
    const seen = new Map<string, number>();
    for (const l of items) seen.set(`${l.area_name}|${l.name}`, (seen.get(`${l.area_name}|${l.name}`) ?? 0) + 1);
    const groups = new Map<string, { label: string; value: string }[]>();
    for (const l of items) {
      const g = groups.get(l.area_name) ?? [];
      const dup = (seen.get(`${l.area_name}|${l.name}`) ?? 0) > 1;
      g.push({ label: dup ? `${l.name} (${l.tenant_name})` : l.name, value: l.id });
      groups.set(l.area_name, g);
    }
    return [...groups].map(([label, opts]) => ({ label, options: opts }));
  }, [locations.data]);

  const quote = useQuery({
    queryKey: ["public-quote", locationId, vehicleType, date],
    queryFn: () =>
      unwrap(
        api.GET("/v1/public/tickets/quote", {
          params: { query: { location_id: locationId!, vehicle_type: vehicleType, use_date: date! } },
        }),
      ),
    enabled: Boolean(locationId && vehicleType && date),
  });

  const buy = useMutation({
    mutationFn: async (v: Values) => {
      const body = {
        location_id: v.location_id!,
        plate: cleanPlate(v.plate ?? ""),
        vehicle_type: v.vehicle_type,
        use_date: v.use_date.format("YYYY-MM-DD"),
      };
      const key = JSON.stringify(body);
      if (pending.current?.key !== key) pending.current = { key, id: newId() };
      return unwrap(api.POST("/v1/public/tickets", { body: { ...body, ticket_id: pending.current.id } }));
    },
    onSuccess: (r) => {
      if (r.outcome !== "accepted" || !r.qr) {
        message.error(ticketOutcomeText(r.outcome));
        return;
      }
      pending.current = null;
      saveTicket({ qr: r.qr, plate_no: r.plate_no ?? "", use_date: r.use_date ?? "", area_name: r.area_name });
      router.push(ticketHref(r.qr));
    },
    onError: (e) => message.error(e.message),
  });

  const q = quote.data;
  const accepted = q?.outcome === "accepted";

  return (
    <Card>
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ vehicle_type: "motor", use_date: dayjs() }}
        onFinish={(v) => buy.mutate(v)}
      >
        <Form.Item name="location_id" label="Lokasi parkir" rules={[{ required: true, message: "Pilih lokasi" }]}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Cari nama lokasi"
            loading={locations.isPending}
            options={options}
            notFoundContent={locations.isError ? locations.error.message : "Lokasi tidak ditemukan"}
          />
        </Form.Item>
        <Form.Item name="vehicle_type" label="Jenis kendaraan">
          <Segmented block options={VEHICLE_TYPES.map((t) => ({ label: VEHICLE_LABEL[t], value: t }))} />
        </Form.Item>
        <Form.Item name="use_date" label="Tanggal pakai" rules={[{ required: true, message: "Pilih tanggal" }]}>
          <DatePicker
            style={{ width: "100%" }}
            format="dddd, D MMMM YYYY"
            allowClear={false}
            inputReadOnly
            disabledDate={(d) => d.isBefore(dayjs(), "day") || d.isAfter(dayjs().add(MAX_DAYS_AHEAD, "day"), "day")}
          />
        </Form.Item>
        <Form.Item
          name="plate"
          label="Plat nomor"
          extra="Karcis hanya berlaku untuk plat ini. Periksa lagi sebelum membayar."
          rules={[{ required: true, message: "Isi plat nomor" }]}
          normalize={(v: string) => v.toUpperCase()}
        >
          <Input className="mono" placeholder="N 1234 AB" maxLength={12} autoComplete="off" />
        </Form.Item>

        {quote.isError && <Alert type="error" showIcon message={quote.error.message} style={{ marginBottom: 16 }} />}
        {q && !accepted && <Alert type="warning" showIcon message={ticketOutcomeText(q.outcome)} style={{ marginBottom: 16 }} />}
        {accepted && q.price !== undefined && (
          <Typography.Paragraph>
            Harga: <Typography.Text strong>{rupiah(q.price)}</Typography.Text>
            {q.area_name && <Typography.Text type="secondary"> · berlaku di lokasi Park-On {q.area_name}</Typography.Text>}
          </Typography.Paragraph>
        )}

        <Button type="primary" htmlType="submit" block size="large" loading={buy.isPending} disabled={!accepted}>
          {accepted && q.price !== undefined ? `Bayar ${rupiah(q.price)}` : "Bayar"}
        </Button>
        <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
          Uji coba: pembayaran masih simulasi dan langsung dianggap lunas.
        </Typography.Paragraph>
      </Form>
    </Card>
  );
}
