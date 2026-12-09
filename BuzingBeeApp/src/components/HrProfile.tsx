import React, { useState } from "react";
import { View, Text, Pressable, TextInput, Alert, ScrollView } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { applyLeave, cancelLeave, getMyProfile, type MyProfile, type Payslip } from "../api/mobile";
import { Button, Icon } from "./ui";
import { colors } from "../theme";

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const monthName = (m: string) =>
  new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const dayName = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" });
const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ordinal = (n: number) => `${n}${[1, 21].includes(n) ? "st" : [2, 22].includes(n) ? "nd" : [3, 23].includes(n) ? "rd" : "th"}`;

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const STATUS = {
  pending: { label: "Waiting", bg: colors.brandTint, fg: colors.brandDark },
  approved: { label: "Approved", bg: colors.successTint, fg: colors.success },
  rejected: { label: "Rejected", bg: "#FDECEC", fg: colors.danger },
} as const;

// Telecaller HR block on the profile: emp ID, salary setup, this month's pay,
// leave requests and salary slips (download as PDF).
export default function HrProfile() {
  const { data } = useQuery({ queryKey: ["my-profile"], queryFn: getMyProfile });
  if (!data?.telecaller) return null;
  const t = data.telecaller;
  const m = data.month!;

  return (
    <>
      <Section title="Employment">
        <Row label="Emp ID" value={t.empId || "—"} />
        <Row label="Designation" value={t.designation} />
        {t.joinedOn && <Row label="Joined on" value={new Date(t.joinedOn).toLocaleDateString("en-IN")} />}
        <Row label="Monthly salary" value={rupees(t.salary)} />
        <Row label="Incentive" value={`${t.incentivePct}% of won deals`} />
        <Row label="Free leaves" value={`${t.paidLeaves} a month`} />
        <Row
          label="Week off"
          value={t.weekOffs.length ? t.weekOffs.map((d) => WEEKDAYS[d]).join(", ") : "None"}
        />
        <Row label="Salary slip on" value={`${ordinal(t.salaryDay)} of every month`} last />
      </Section>

      <Section title={`${monthName(m.month)} so far`}>
        <Row label="Leaves taken" value={`${m.leaveDays} day(s)`} />
        <Row label="Leave cut" value={m.leaveDeduction ? `−${rupees(m.leaveDeduction)}` : rupees(0)} />
        <Row label="Incentive" value={`${rupees(m.incentive)} (${m.converted} won)`} />
        <Row label="Net pay so far" value={rupees(m.net)} strong last />
      </Section>

      <Leaves leaves={data.leaves ?? []} weekOffs={t.weekOffs} />
      <Slips slips={data.payslips ?? []} profile={data} />
    </>
  );
}

function Leaves({ leaves, weekOffs }: { leaves: NonNullable<MyProfile["leaves"]>; weekOffs: number[] }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [half, setHalf] = useState(false);
  const [reason, setReason] = useState("");
  // Next 30 days, without the weekly days off
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d;
  }).filter((d) => !weekOffs.includes(d.getDay()));
  const refresh = () => qc.invalidateQueries({ queryKey: ["my-profile"] });

  const apply = useMutation({
    mutationFn: () => applyLeave({ date, half, reason: reason.trim() }),
    onSuccess: () => {
      setOpen(false);
      setDate("");
      setHalf(false);
      setReason("");
      refresh();
      Alert.alert("Leave applied", "Your manager will approve or reject it.");
    },
    onError: (e: Error) => Alert.alert("Couldn't apply", e.message),
  });
  const withdraw = useMutation({
    mutationFn: (id: string) => cancelLeave(id),
    onSuccess: refresh,
    onError: (e: Error) => Alert.alert("Couldn't withdraw", e.message),
  });

  return (
    <>
      <View className="mb-2 mt-7 flex-row items-center">
        <Text className="flex-1 text-[15px] font-bold text-ink">Leaves</Text>
        {!open && <Button small variant="secondary" label="Apply leave" icon="plus" onPress={() => setOpen(true)} />}
      </View>

      {open && (
        <View className="mb-3 gap-3 rounded-2xl bg-card p-4">
          <Text className="text-[13px] font-semibold text-muted">Day</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {days.map((d) => {
              const k = ymd(d);
              const on = k === date;
              return (
                <Pressable
                  key={k}
                  onPress={() => setDate(k)}
                  className={`w-14 items-center rounded-xl py-2 ${on ? "bg-brand" : "bg-bg"}`}
                >
                  <Text className={`text-[11px] ${on ? "text-white" : "text-muted"}`}>
                    {d.toLocaleDateString("en-IN", { weekday: "short" })}
                  </Text>
                  <Text className={`text-[17px] font-bold ${on ? "text-white" : "text-ink"}`}>{d.getDate()}</Text>
                  <Text className={`text-[10px] ${on ? "text-white" : "text-muted"}`}>
                    {d.toLocaleDateString("en-IN", { month: "short" })}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View className="flex-row gap-2">
            {[false, true].map((h) => (
              <Pressable
                key={String(h)}
                onPress={() => setHalf(h)}
                className={`flex-1 items-center rounded-xl py-2.5 ${half === h ? "bg-brand-tint" : "bg-bg"}`}
              >
                <Text className={`text-[14px] font-semibold ${half === h ? "text-brand-dark" : "text-muted"}`}>
                  {h ? "Half day" : "Full day"}
                </Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder="Reason"
            placeholderTextColor={colors.textFaint}
            className="rounded-xl bg-bg px-3 py-2.5 text-[15px] text-ink"
          />
          <View className="flex-row gap-2">
            <Button variant="ghost" label="Cancel" onPress={() => setOpen(false)} style={{ flex: 1 }} />
            <Button
              label="Apply"
              onPress={() => apply.mutate()}
              loading={apply.isPending}
              disabled={!date || !reason.trim()}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      )}

      <View className="overflow-hidden rounded-2xl bg-card">
        {leaves.length ? (
          leaves.map((l, i) => {
            const st = STATUS[l.status];
            return (
              <View
                key={l.id}
                className={`flex-row items-center gap-3 px-4 py-3 ${i === leaves.length - 1 ? "" : "border-b border-hair"}`}
              >
                <View className="flex-1">
                  <Text className="text-[15px] text-ink">
                    {dayName(l.date)}
                    {l.half ? " · half day" : ""}
                  </Text>
                  {l.reason ? (
                    <Text className="text-[12px] text-muted" numberOfLines={1}>
                      {l.reason}
                    </Text>
                  ) : null}
                </View>
                <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: st.bg }}>
                  <Text className="text-[12px] font-bold" style={{ color: st.fg }}>
                    {st.label}
                  </Text>
                </View>
                {l.status === "pending" && (
                  <Pressable
                    hitSlop={8}
                    onPress={() =>
                      Alert.alert("Withdraw leave?", dayName(l.date), [
                        { text: "Keep", style: "cancel" },
                        { text: "Withdraw", style: "destructive", onPress: () => withdraw.mutate(l.id) },
                      ])
                    }
                  >
                    <Text className="text-[13px] font-semibold" style={{ color: colors.danger }}>
                      Withdraw
                    </Text>
                  </Pressable>
                )}
              </View>
            );
          })
        ) : (
          <Text className="px-4 py-3.5 text-[14px] text-muted">No leaves this month.</Text>
        )}
      </View>
    </>
  );
}

function Slips({ slips, profile }: { slips: Payslip[]; profile: MyProfile }) {
  const [busy, setBusy] = useState("");
  const download = async (s: Payslip) => {
    setBusy(s.id);
    try {
      const { uri } = await Print.printToFileAsync({ html: slipHtml(s, profile) });
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: `Salary slip ${monthName(s.month)}`,
        UTI: "com.adobe.pdf",
      });
    } catch (e) {
      Alert.alert("Couldn't make the PDF", (e as Error).message);
    } finally {
      setBusy("");
    }
  };

  return (
    <Section title="Salary slips">
      {slips.length ? (
        slips.map((s, i) => (
          <Pressable
            key={s.id}
            onPress={() => download(s)}
            disabled={!!busy}
            className={`flex-row items-center gap-3 px-4 py-3.5 active:bg-bg ${i === slips.length - 1 ? "" : "border-b border-hair"}`}
          >
            <View className="flex-1">
              <Text className="text-[15px] font-semibold text-ink">{monthName(s.month)}</Text>
              <Text className="text-[12px] text-muted">Net pay {rupees(s.net)}</Text>
            </View>
            <Text className="text-[14px] font-semibold text-brand-dark">
              {busy === s.id ? "Making PDF…" : "Download"}
            </Text>
            <Icon name="chevron-right" size={18} color={colors.textFaint} />
          </Pressable>
        ))
      ) : (
        <Text className="px-4 py-3.5 text-[14px] text-muted">
          No salary slips yet. Your first one comes on the {ordinal(profile.telecaller!.salaryDay)}.
        </Text>
      )}
    </Section>
  );
}

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// The slip as a printable page (same layout as the admin panel's slip)
function slipHtml(s: Payslip, p: MyProfile) {
  const t = p.telecaller!;
  const line = (label: string, value: string, color = "#111", bold = false) =>
    `<tr><td>${esc(label)}</td><td style="text-align:right;color:${color};${bold ? "font-weight:800" : ""}">${esc(value)}</td></tr>`;
  return `<html><head><meta name="viewport" content="width=device-width"/><style>
    body{font-family:Helvetica,Arial,sans-serif;color:#111;padding:32px;font-size:14px}
    h1{margin:0;font-size:22px} .muted{color:#666;font-size:12px}
    .top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px}
    .box{background:#f5f5f5;border-radius:6px;padding:14px;display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:20px}
    table{width:100%;border-collapse:collapse} td{padding:8px 0;border-bottom:1px solid #eee}
    h3{margin:22px 0 6px;font-size:14px}
  </style></head><body>
  <div class="top"><div><h1>${esc(p.company?.name || "BuzingBee")}</h1><div class="muted">${esc(p.company?.address)}</div></div>
  <div style="text-align:right"><div style="font-size:18px;font-weight:700">Salary slip</div><div class="muted">${esc(monthName(s.month))}</div></div></div>
  <div class="box">
    <div><b>Name:</b> ${esc(p.person.username)}</div><div><b>Emp ID:</b> ${esc(t.empId || "—")}</div>
    <div><b>Designation:</b> ${esc(t.designation)}</div><div><b>Phone:</b> ${esc(p.person.phone || "—")}</div>
    <div><b>Days in month:</b> ${s.daysInMonth}</div><div><b>Leave days:</b> ${s.leaveDays}</div>
  </div>
  <table>
    ${line("Monthly salary", rupees(s.salary))}
    ${line(`Leave: ${s.leaveDays} day(s), ${s.paidLeaves} free, ${s.unpaidLeaves} unpaid`, s.leaveDeduction ? `−${rupees(s.leaveDeduction)}` : rupees(0), s.leaveDeduction ? "#c62828" : "#111")}
    ${line(`Incentive: ${s.incentivePct}% of ${rupees(s.wonValue)} (${s.converted.length} converted)`, `+${rupees(s.incentive)}`, "#2e7d32")}
    ${line("Net pay", rupees(s.net), "#111", true)}
  </table>
  ${s.converted.length ? `<h3>Converted clients</h3><table>${s.converted.map((c) => line(`${c.leadId} · ${c.businessName}`, rupees(c.value))).join("")}</table>` : ""}
  ${s.leaves.length ? `<h3>Leaves</h3><div>${esc(s.leaves.map((l) => `${dayName(l.date)}${l.half ? " (half)" : ""}`).join(", "))}</div>` : ""}
  <p class="muted" style="margin-top:32px">Generated on ${esc(new Date(s.generatedAt).toLocaleDateString("en-IN"))}. This is a computer-generated slip.</p>
  </body></html>`;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <Text className="mb-2 mt-7 text-[15px] font-bold text-ink">{title}</Text>
      <View className="overflow-hidden rounded-2xl bg-card">{children}</View>
    </>
  );
}

function Row({ label, value, last, strong }: { label: string; value: string; last?: boolean; strong?: boolean }) {
  return (
    <View className={`flex-row items-center gap-3 px-4 py-3.5 ${last ? "" : "border-b border-hair"}`}>
      <Text className="flex-1 text-[15px] text-ink">{label}</Text>
      <Text className={`shrink text-[15px] ${strong ? "font-extrabold text-ink" : "text-muted"}`} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}
