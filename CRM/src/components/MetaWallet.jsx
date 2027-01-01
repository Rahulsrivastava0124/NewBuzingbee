import { useCallback, useEffect, useState } from "react";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { Wallet } from "lucide-react";
import TextField from "./TextField";
import { crmAPI } from "../services/api";
import { useKeepFresh } from "../services/useKeepFresh";
import { fmtDate } from "../utils/format";
import { count, rupees } from "../utils/plan";
import { FormDialog } from "./parts";

// Where Meta shows the real balance and takes money by UPI. It tells the balance to no other app
const META_WALLET = "https://business.facebook.com/billing_hub/accounts/";

// Out of the header for now (1 January 2027). To bring it back, in Shell.jsx before {account}:
// {hasAccess(admin, "whatsapp.update") && <MetaWallet small={!isDesktop} />}
// About what is left for WhatsApp messages: what they wrote from Meta, less what was charged since
export default function MetaWallet({ small }) {
  const [wallet, setWallet] = useState(null);
  const [amount, setAmount] = useState(null); // what is typed; null = the window is shut
  const load = useCallback(() => crmAPI.whatsappWallet().then(setWallet, () => {}), []); // the last one stays
  useEffect(() => {
    load();
  }, [load]);
  useKeepFresh(load, 60000);

  const known = wallet && wallet.left !== null;
  const text = known ? `About ${rupees(wallet.left)} left` : "Meta wallet";
  const spent = known && [`${count(wallet.messages, "message")} charged since then, ${rupees(wallet.spent)} with GST.`, wallet.unpriced > 0 && `${wallet.unpriced} to other countries not counted.`].filter(Boolean).join(" ");
  return (
    <>
      <Button
        variant={small ? "text" : "outlined"}
        color={known && wallet.low ? "error" : "inherit"}
        startIcon={<Wallet size={small ? 20 : 18} />}
        onClick={() => setAmount("")}
        aria-label={known ? `Meta wallet: ${text}` : text}
        sx={{ whiteSpace: "nowrap", minHeight: small ? 44 : undefined, ...(small && { minWidth: 44, px: 1, "& .MuiButton-startIcon": { mr: known ? 0.75 : 0, ml: 0 } }) }}
      >
        {small ? known && `~${rupees(wallet.left)}` : text}
      </Button>
      {amount !== null && (
        <FormDialog
          title="Meta wallet"
          disabled={!(amount.trim() && Number(amount) >= 0)}
          onSave={async () => setWallet(await crmAPI.saveWhatsappWallet(Number(amount)))}
          onClose={() => setAmount(null)}
        >
          {known && (
            <div>
              <Typography sx={{ fontSize: 22, fontWeight: 500, color: wallet.low ? "error.main" : undefined }}>{text}</Typography>
              <Typography color="textSecondary" sx={{ fontSize: 14.5 }}>
                {`${rupees(wallet.amount)} on ${fmtDate(wallet.at)}. ${spent}`}
              </Typography>
            </div>
          )}
          <TextField
            label="Balance in Meta now"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            autoFocus
            fullWidth
            slotProps={{ htmlInput: { inputMode: "decimal", maxLength: 10 }, input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> } }}
            helperText={
              <>
                Copy &quot;Available funds&quot; from{" "}
                <Link href={META_WALLET} target="_blank" rel="noopener noreferrer">
                  Meta
                </Link>
                , and again each time you add money there.
              </>
            }
          />
        </FormDialog>
      )}
    </>
  );
}
