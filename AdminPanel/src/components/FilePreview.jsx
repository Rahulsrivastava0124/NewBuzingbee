// PDF and image previews built on react-pdf (pdf.js). Loaded lazily, so pdf.js only
// downloads on pages that show files.
import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import ErrorBoundary from "./ErrorBoundary";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const Spinner = () => (
  <Box
    sx={{
      display: "grid",
      placeItems: "center",
      width: "100%",
      height: "100%",
      minHeight: 120,
    }}
  >
    <CircularProgress size={22} />
  </Box>
);

const PdfFallback = () => (
  <Stack
    spacing={0.5}
    sx={{
      alignItems: "center",
      justifyContent: "center",
      height: "100%",
      color: "error.main",
    }}
  >
    <FileText size={34} strokeWidth={1.5} />
    <Typography sx={{ fontSize: 12, fontWeight: 700 }}>PDF</Typography>
  </Stack>
);

// First page of a PDF, drawn at the card's width
export function PdfThumb({ url, width }) {
  return (
    // pdf.js can throw instead of reporting (e.g. its worker failed to load); show the icon then
    <ErrorBoundary fallback={<PdfFallback />}>
      <Document
        file={url}
        loading={<Spinner />}
        error={<PdfFallback />}
        noData={<PdfFallback />}
      >
        <Page
          pageNumber={1}
          width={width}
          renderTextLayer={false}
          renderAnnotationLayer={false}
          loading={<Spinner />}
        />
      </Document>
    </ErrorBoundary>
  );
}

// Full view: the image, or every page of the PDF, with open-in-tab and download
export function PreviewDialog({ open, onClose, url, name, isPdf }) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down("sm"));
  const [pages, setPages] = useState(0);
  const pageWidth = phone ? window.innerWidth - 32 : 760;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={phone}
      maxWidth={false}
      slotProps={{
        paper: { sx: { bgcolor: "#1f2937", width: phone ? "100%" : 820 } },
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: "center",
          px: 2,
          py: 1.25,
          color: "#fff",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <Typography
          noWrap
          sx={{ flex: 1, fontWeight: 600, fontSize: 14.5 }}
          title={name}
        >
          {name}
          {isPdf && pages > 0 && (
            <Box component="span" sx={{ ml: 1, fontWeight: 400, opacity: 0.7 }}>
              {pages} page{pages > 1 ? "s" : ""}
            </Box>
          )}
        </Typography>
        <Button
          size="small"
          href={url}
          target="_blank"
          rel="noopener"
          startIcon={<ExternalLink size={15} />}
          sx={{ color: "#fff", display: { xs: "none", sm: "inline-flex" } }}
        >
          Open in tab
        </Button>
        <IconButton
          size="small"
          component="a"
          href={url}
          download={name}
          aria-label="Download"
          sx={{ color: "#fff" }}
        >
          <Download size={18} />
        </IconButton>
        <IconButton
          size="small"
          onClick={onClose}
          aria-label="Close preview"
          sx={{ color: "#fff" }}
        >
          <X size={18} />
        </IconButton>
      </Stack>
      <Box
        sx={{
          p: 2,
          overflow: "auto",
          maxHeight: phone ? "none" : "80vh",
          display: "flex",
          justifyContent: "center",
        }}
      >
        {isPdf ? (
          <ErrorBoundary
            fallback={
              <Typography sx={{ color: "#fff" }}>
                This PDF could not be shown. Use download instead.
              </Typography>
            }
          >
            <Document
              file={url}
              onLoadSuccess={({ numPages }) => setPages(numPages)}
              loading={<Spinner />}
              error={
                <Typography sx={{ color: "#fff" }}>
                  This PDF could not be shown. Use download instead.
                </Typography>
              }
            >
              <Stack spacing={2}>
                {Array.from({ length: pages }, (_, i) => (
                  <Box key={i} sx={{ boxShadow: 3, bgcolor: "#fff" }}>
                    <Page
                      pageNumber={i + 1}
                      width={pageWidth}
                      renderAnnotationLayer={false}
                      renderTextLayer={false}
                      loading={<Spinner />}
                    />
                  </Box>
                ))}
              </Stack>
            </Document>
          </ErrorBoundary>
        ) : (
          <Box
            component="img"
            src={url}
            alt={name}
            sx={{
              maxWidth: "100%",
              maxHeight: phone ? "calc(100vh - 100px)" : "75vh",
              objectFit: "contain",
              display: "block",
            }}
          />
        )}
      </Box>
    </Dialog>
  );
}
