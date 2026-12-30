import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import QRCode from "qrcode";
import { financeAPI } from "../../services/api";
import DateField from "../../components/DateField";
import { Modal } from "./shared";
import { PAYMENT_METHODS, dateToApi, money, toInputDate } from "./format";

// UPI QR for paying a user's expenses: scan with any UPI app and the payee and amount
// are filled in. Uses the UPI ID they saved in Settings > Payment details.
function UpiQr({ user, amount }) {
  const upiId = user.payment?.upiId || "";
  const name = user.payment?.bankAccountName || user.username;
  const amt = Number(amount) > 0 ? Number(amount).toFixed(2) : "";
  const link = upiId
    ? "upi://pay?" +
      [
        ["pa", upiId],
        ["pn", name],
        ["am", amt],
        ["cu", "INR"],
        ["tn", "Expense reimbursement"],
      ]
        .filter(([, v]) => v)
        // keep "@" literal: some UPI apps don't decode %40 in the payee address
        .map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, "@")}`)
        .join("&")
    : "";
  const [qr, setQr] = useState({ link: "", url: "" });
  useEffect(() => {
    if (!link) return;
    let live = true;
    QRCode.toDataURL(link, { margin: 1, width: 220 })
      .then((url) => live && setQr({ link, url }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [link]);

  if (!upiId) {
    return (
      <Alert severity="info">
        {user.username} hasn&apos;t saved a UPI ID yet. They can add it in Settings › Payment details to get a
        pay-by-QR code here.
      </Alert>
    );
  }
  return (
    <Stack direction="row" spacing={2} alignItems="center" sx={{ p: 1.5, border: 1, borderColor: "divider", borderRadius: 1.5 }}>
      {qr.link === link && qr.url ? (
        <Box component="img" src={qr.url} alt={`UPI QR code to pay ${name}`} sx={{ width: 140, height: 140 }} />
      ) : (
        <Box sx={{ width: 140, height: 140 }} />
      )}
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>Scan to pay with UPI</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ wordBreak: "break-all" }}>
          {name} · {upiId}
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>
          {amt ? money(Number(amt)) : "Enter an amount to add it to the QR"}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          After paying, press Record payment.
        </Typography>
      </Box>
    </Stack>
  );
}

// Super admin pays into a user's expense wallet: pays back what they're owed, and anything
// above that stays as balance for their future expenses. Amount starts at what is owed.
export default function PayWalletModal({ user, wallet, onClose, onPaid }) {
  const owed = -(wallet?.balance || 0);
  const [paying, setPaying] = useState({
    amount: owed > 0 ? owed : "",
    method: "upi",
    paidAt: toInputDate(),
    note: "",
    showQr: false,
  });
  const [saving, setSaving] = useState(false);
  const [payError, setPayError] = useState("");

  // UPI to someone with a saved UPI ID is two steps: Pay shows the QR, then Record payment
  const usesQr = paying.method === "upi" && Boolean(user.payment?.upiId);
  // Changing the amount or method hides the QR again until Pay is pressed
  const setPay = (k) => (e) =>
    setPaying({ ...paying, [k]: e.target.value, ...(k === "amount" || k === "method" ? { showQr: false } : {}) });

  const submitPay = async (e) => {
    e.preventDefault();
    if (usesQr && !paying.showQr) {
      setPaying({ ...paying, showQr: true });
      return;
    }
    setSaving(true);
    setPayError("");
    try {
      const { showQr: _showQr, ...body } = paying;
      await financeAPI.expenseWallets.pay(user._id, { ...body, paidAt: dateToApi(body.paidAt) });
      onPaid(`Paid ${money(body.amount)} to ${user.username}`);
    } catch (err) {
      setPayError(err.message || "Could not record payment");
      setSaving(false);
    }
  };

  return (
    <Modal title={`Pay ${user.username}`} onClose={onClose}>
      <Box component="form" onSubmit={submitPay}>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {wallet && (
            <Typography variant="body2" color="text.secondary">
              Spent from own wallet {money(wallet.spent)} · Received {money(wallet.paid)}
              {wallet.balance < 0 && ` · Owed ${money(-wallet.balance)}`}
            </Typography>
          )}
          <TextField
            type="number"
            label="Amount (₹)"
            required
            value={paying.amount}
            onChange={setPay("amount")}
            helperText="Anything above what is owed stays in their wallet as balance for future expenses"
            slotProps={{ htmlInput: { min: 0.01, step: "any" } }}
          />
          {paying.method === "upi" && (!user.payment?.upiId || paying.showQr) && (
            <UpiQr user={user} amount={paying.amount} />
          )}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField select label="Paid via" value={paying.method} onChange={setPay("method")}>
              {PAYMENT_METHODS.map(([v, l]) => (
                <MenuItem key={v} value={v}>
                  {l}
                </MenuItem>
              ))}
            </TextField>
            <DateField label="Date" value={paying.paidAt} onChange={setPay("paidAt")} />
          </Stack>
          <TextField label="Note" value={paying.note} onChange={setPay("note")} />
          {payError && <Alert severity="error">{payError}</Alert>}
        </Stack>
        <DialogActions sx={{ px: 0, pt: 3, pb: 0 }}>
          <Button color="inherit" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving
              ? "Saving..."
              : usesQr && !paying.showQr
                ? `Pay${Number(paying.amount) > 0 ? ` ${money(paying.amount)}` : ""}`
                : "Record payment"}
          </Button>
        </DialogActions>
      </Box>
    </Modal>
  );
}
