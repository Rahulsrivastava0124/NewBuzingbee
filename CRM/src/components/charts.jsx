import { useId, useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { ArrowDown, ArrowUp, ChartColumn, ChartLine, Table2 } from "lucide-react";
import { LoadingState } from "./common";
import { Panel } from "./parts";
import { stageColor } from "../pages/crm/pipelineStages";

// A line on its own is honey; the one it is shown with is blue
const HONEY = "#e8920a";
const COLORS = [HONEY, "#3b82f6"];
const GRID = "#ebe7e5";
const plain = (n) => n.toLocaleString("en-IN");

const RANGES = [
  [7, "7 days"],
  [30, "30 days"],
  [84, "12 weeks"],
];
export const RangeToggle = ({ value, onChange }) => (
  <ToggleButtonGroup exclusive value={value} onChange={(_, v) => v && onChange(v)} aria-label="Time to look at" sx={{ "& button": { flex: { xs: "1 0 auto", sm: "none" } } }}>
    {RANGES.map(([days, label]) => (
      <ToggleButton key={days} value={days}>
        {label}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
);

// "24 before": what it was in the same stretch of time before
export function Change({ now, before, format = (n) => n.toLocaleString("en-IN") }) {
  const Icon = now > before ? ArrowUp : ArrowDown;
  return (
    <Stack direction="row" component="span" sx={{ alignItems: "center", gap: 0.5, color: now === before ? "text.secondary" : now > before ? "#047857" : "#b91c1c" }}>
      {now !== before && <Icon size={14} aria-label={now > before ? "Up" : "Down"} />}
      {now === before ? "Same as before" : `${format(before)} before`}
    </Stack>
  );
}

// What a chart says about the place under the pointer. rows: [name, value, colour?]
const ChartTip = ({ title, rows }) => (
  <Paper sx={{ px: 1.5, py: 1, fontSize: 13.5, boxShadow: "0 6px 20px rgba(46, 26, 96, 0.12)" }}>
    <Box sx={{ fontWeight: 500 }}>{title}</Box>
    {rows.map(([name, value, color]) => (
      <Stack key={name} direction="row" sx={{ alignItems: "center", gap: 0.75 }}>
        {color && <Swatch color={color} />}
        {name}: <b>{value}</b>
      </Stack>
    ))}
  </Paper>
);
const Swatch = ({ color }) => <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: color }} />;

// Numbers over time as soft lines, or as columns. data: [{ label, title?, <key>: number }];
// series: [{ key, name, tipOnly?, format? }], one line (or column) for each unless it is only told in the box beside a point
export function TrendChart({ data, series, format = plain, axis = format, top = "auto", columns }) {
  const id = useId();
  const theme = useTheme();
  const tick = { fontSize: 12.5, fill: theme.palette.text.primary };
  const lines = series.filter((s) => !s.tipOnly);
  const best = data.reduce((most, d, i) => (d[lines[0].key] > (data[most][lines[0].key] ?? 0) ? i : most), 0);
  const color = (s) => COLORS[lines.indexOf(s)];
  const Chart = columns ? BarChart : AreaChart;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <Chart data={data} margin={{ top: 14, right: 22, left: 0, bottom: 0 }} barGap={2}>
        <defs>
          {lines.map((s, i) => (
            <linearGradient key={s.key} id={`trend-${id}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color(s)} stopOpacity={i ? 0.2 : 0.32} />
              <stop offset="100%" stopColor={color(s)} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={tick} tickMargin={8} minTickGap={14} />
        <YAxis axisLine={false} tickLine={false} tick={tick} width={axis === plain ? 42 : 54} domain={[0, top]} allowDecimals={false} tickFormatter={axis} />
        {/* the busiest point is pointed out until the mouse picks another */}
        <RTooltip
          key={`${data.length} ${best}`}
          defaultIndex={best}
          isAnimationActive={false}
          cursor={columns ? { fill: COLORS[0], fillOpacity: 0.08 } : { stroke: COLORS[0], strokeOpacity: 0.55, strokeDasharray: "3 3" }}
          content={({ active, payload }) => {
            const d = active && payload?.[0]?.payload;
            return d ? <ChartTip title={d.title || d.label} rows={series.map((s) => [s.name, (s.format || format)(d[s.key]), lines.length > 1 && color(s)])} /> : null;
          }}
        />
        {lines.map((s) =>
          columns ? (
            <Bar key={s.key} dataKey={s.key} fill={color(s)} radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
          ) : (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              stroke={color(s)}
              strokeWidth={2}
              fill={`url(#trend-${id}-${s.key})`}
              dot={false}
              activeDot={{ r: 6, fill: color(s), stroke: "#fff", strokeWidth: 2 }}
              connectNulls
              isAnimationActive={false}
            />
          ),
        )}
      </Chart>
    </ResponsiveContainer>
  );
}

// The same numbers as a ruled table, the newest on top (the hours of a day keep their order).
// One number on its own gets a second column: how it changed from the one before
function TrendTable({ data, series, first, format }) {
  const overTime = first !== "Time";
  const [only, more] = series;
  const rows = data.map((d, i) => ({ ...d, before: data[i - 1] }));
  if (overTime) rows.reverse();
  return (
    <Box sx={{ maxHeight: "100%", overflow: "auto", border: 1, borderColor: "divider", borderRadius: 1.5 }}>
      <Table
        size="small"
        stickyHeader
        sx={{
          "&& .MuiTableCell-root": { px: 1.5, borderRight: 1, borderColor: "divider" },
          "&& .MuiTableCell-root:last-of-type": { borderRight: 0 },
          "& .MuiStack-root": { justifyContent: "flex-end" },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>{first}</TableCell>
            {series.map((s) => (
              <TableCell key={s.key} align="right">
                {s.name}
              </TableCell>
            ))}
            {!more && <TableCell align="right">Change</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((d, i) => (
            <TableRow key={i}>
              <TableCell>{d.title || d.label}</TableCell>
              {series.map((s) => (
                <TableCell key={s.key} align="right" sx={{ fontWeight: 500 }}>
                  {d[s.key] == null ? "—" : (s.format || format)(d[s.key])}
                </TableCell>
              ))}
              {!more && <TableCell align="right">{d.before ? <Change now={d[only.key]} before={d.before[only.key]} format={format} /> : "—"}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}

// The looks of a chart card; its button goes round them
const LOOKS = [
  ["line chart", ChartLine],
  ["column chart", ChartColumn],
  ["table", Table2],
];

// A card with numbers over time (see TrendChart), as tall as the card beside it. Its button turns the
// lines into columns, then into a table with every value, then back. data: null while it loads; first: what the table's first column is
export function TrendPanel({ title, hint, action, data, series, first = "Date", format = plain, axis, top, empty }) {
  const [look, setLook] = useState(0);
  const next = (look + 1) % LOOKS.length;
  const [nextLook, NextIcon] = LOOKS[next];
  const asTable = look === 2;
  const lines = series.filter((s) => !s.tipOnly);
  const nothing = !data?.some((d) => lines.some((s) => d[s.key]));

  return (
    <Panel
      title={title}
      hint={action ? <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>{hint}</Box> : hint}
      sx={{ height: "100%", display: "flex", flexDirection: "column" }}
      action={
        <Stack direction="row" sx={{ alignItems: "center", gap: 0.5, flexShrink: 0 }}>
          {action}
          {!nothing && (
            <Tooltip title={`Show as ${nextLook}`}>
              <IconButton
                size="small"
                onClick={() => setLook(next)}
                aria-label={`Show as ${nextLook}`}
                sx={{ color: "text.secondary", "@keyframes turn": { from: { transform: "rotate(-90deg)", opacity: 0 } }, "& svg": { animation: "turn .25s ease" } }}
              >
                <NextIcon size={18} />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      }
    >
      {!data ? (
        <LoadingState />
      ) : nothing ? (
        <Nothing text={empty} />
      ) : (
        <>
          {lines.length > 1 && !asTable && (
            <Stack direction="row" sx={{ gap: 2, mb: 1, flexWrap: "wrap", justifyContent: "center" }}>
              {lines.map((s, i) => (
                <Stack key={s.key} direction="row" sx={{ alignItems: "center", gap: 0.75, fontSize: 13.5 }}>
                  <Swatch color={COLORS[i]} />
                  {s.name}
                </Stack>
              ))}
            </Stack>
          )}
          <Box sx={{ position: "relative", flex: 1, minHeight: { xs: 250, sm: 320 } }}>
            <Box sx={{ position: "absolute", inset: 0, overflow: "auto" }}>
              {asTable ? <TrendTable data={data} series={series} first={first} format={format} /> : <TrendChart key={look} data={data} series={series} format={format} axis={axis} top={top} columns={look === 1} />}
            </Box>
          </Box>
        </>
      )}
    </Panel>
  );
}

const Nothing = ({ text }) => (
  <Typography color="text.secondary" sx={{ fontSize: 14.5, py: 2 }}>
    {text}
  </Typography>
);

// A card with one bar for each name, biggest first (or in the order of the steps).
// rows: [{ label, n, note? }]; note stands beside the number
export function BarPanel({ title, hint, rows, empty }) {
  const max = Math.max(...rows.map((r) => r.n), 1);
  return (
    <Panel title={title} hint={hint}>
      {rows.some((r) => r.n) ? (
        <Box
          component="dl"
          sx={{ m: 0, display: "grid", gridTemplateColumns: "minmax(88px, max-content) 1fr auto auto", columnGap: 1.5, rowGap: 1.75, alignItems: "center", fontSize: 14.5 }}
        >
          {rows.map((r) => (
            <Box key={r.label} sx={{ display: "contents" }}>
              <Typography component="dt" title={r.label} noWrap sx={{ fontSize: 14.5, maxWidth: { xs: 130, sm: 220 } }}>
                {r.label}
              </Typography>
              <Box aria-hidden sx={{ height: 12 }}>
                <Box sx={{ height: "100%", width: `${(r.n / max) * 100}%`, minWidth: r.n ? 3 : 0, bgcolor: HONEY, borderRadius: "0 4px 4px 0" }} />
              </Box>
              <Box component="dd" sx={{ m: 0, textAlign: "right", fontWeight: 500 }}>
                {plain(r.n)}
              </Box>
              <Box component="dd" sx={{ m: 0, textAlign: "right", color: "text.secondary", whiteSpace: "nowrap" }}>
                {r.note}
              </Box>
            </Box>
          ))}
        </Box>
      ) : (
        <Nothing text={empty} />
      )}
    </Panel>
  );
}

// From many to few: each step narrower than the one before. The shape is the same whatever the numbers;
// the share beside each says how many of the step above came this far. steps: [{ stage, place, label, n }]
// A step has its stage's colour on the board; steps that are not stages take the board's colours in order.
export function Funnel({ steps }) {
  const lean = 24.8 / steps.length; // how much each side comes in from step to step
  return (
    <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: "4px", maxWidth: 560, mx: "auto" }}>
      {steps.map((s, i) => {
        const from = steps[i - 1]?.n;
        const share = from ? Math.round((s.n / from) * 1000) / 10 : null;
        const [top, bottom] = [i * lean + 1, (i + 0.8) * lean + 1];
        const color = stageColor(s.stage || (i ? "" : "new"), s.place ?? i);
        return (
          <Box component="li" key={s.label} sx={{ position: "relative", height: 48, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Box component="svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden sx={{ position: "absolute", inset: "5px 0", width: "100%", height: "calc(100% - 10px)", overflow: "visible" }}>
              <polygon points={`${top},0 ${100 - top},0 ${100 - bottom},100 ${bottom},100`} fill={color} stroke={color} strokeWidth="10" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </Box>
            <Stack direction="row" sx={{ position: "relative", color: "#fff", fontWeight: 500, alignItems: "center", gap: { xs: 0.75, sm: 1.5 }, fontSize: { xs: 13, sm: 14.5 }, whiteSpace: "nowrap" }}>
              <Box component="b" sx={{ fontSize: { xs: 16, sm: 20 }, letterSpacing: "-0.02em" }}>
                {plain(s.n)}
              </Box>
              <span>{s.label}</span>
              {share !== null && share <= 100 && <span>({share}%)</span>}
            </Stack>
          </Box>
        );
      })}
    </Box>
  );
}
