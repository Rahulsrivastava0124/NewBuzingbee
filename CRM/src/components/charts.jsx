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
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { motion } from "motion/react";
import { ArrowDown, ArrowUp, ChartColumn, ChartLine, Table2 } from "lucide-react";
import { LoadingState } from "./common";
import { Panel } from "./parts";
import CountUp from "./reactbits/CountUp";
import { stageColor } from "../pages/crm/pipelineStages";

// A line on its own is honey; the one it is shown with is blue
const HONEY = "#e8920a";
const COLORS = [HONEY, "#3b82f6"];
// The parts of a ring, in this order: neighbours stay apart for colour-blind eyes too. Grey is what is left
const PARTS = [HONEY, "#3b82f6", "#00b894", "#6a4ce2", "#ee7fac", "#a8a29e"];
const GRID = "var(--mui-palette-divider)";
const plain = (n) => n.toLocaleString("en-IN");

const RANGES = [
  [1, "Today"],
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
    <Stack direction="row" component="span" sx={{ alignItems: "center", gap: 0.5, color: now === before ? "text.secondary" : now > before ? "var(--green)" : "var(--red)" }}>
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
  const tick = { fontSize: 12.5, fill: theme.vars.palette.text.primary };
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
              activeDot={{ r: 6, fill: color(s), stroke: "var(--mui-palette-background-paper)", strokeWidth: 2 }}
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

// A card with one whole cut into its parts, as a ring with the total in the middle and every part named
// beside it. rows: [{ label, n, color?, ...numbers }]; note(row): words after its share, like what it won. With a colour each (stages) they stay as they are; without,
// biggest first: the first five get one, the rest go together. unit: what is counted, for one and for many
export function RingPanel({ title, hint, rows, unit, note, empty }) {
  const total = rows.reduce((sum, r) => sum + r.n, 0);
  const few = rows[0]?.color ? rows.length : PARTS.length - 1;
  const add = (all) => all.reduce((sum, r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "number" ? (sum[k] || 0) + v : v])), {});
  const rest = rows.slice(few);
  const parts = [
    ...rows.slice(0, few),
    ...(rest.length > 1 ? [{ ...add(rest), label: `${rest.length} more` }] : rest),
  ].map((r, i) => ({ ...r, fill: r.color || PARTS[i], share: r.n && r.n / total < 0.01 ? "<1%" : `${Math.round((r.n / total) * 100)}%` }));
  const side = { m: 0, textAlign: "right", whiteSpace: "nowrap" };
  return (
    <Panel title={title} hint={hint} sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {total ? (
        <Box sx={{ flex: 1, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", columnGap: 4, rowGap: 2.5 }}>
          <Box aria-hidden sx={{ position: "relative", width: 210, height: 210, flexShrink: 0 }}>
            <Stack sx={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
              <Box sx={{ fontSize: 30, lineHeight: 1.15, fontWeight: 500, letterSpacing: "-0.02em" }}><CountUp to={total} separator="," duration={0.9} /></Box>
              <Box sx={{ fontSize: 13.5, color: "text.secondary" }}>{unit[total === 1 ? 0 : 1]}</Box>
            </Stack>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart accessibilityLayer={false}>
                <Pie data={parts.filter((r) => r.n)} dataKey="n" nameKey="label" innerRadius={72} outerRadius={102} startAngle={90} endAngle={-270} minAngle={4} stroke="var(--mui-palette-background-paper)" strokeWidth={parts.filter((r) => r.n).length > 1 ? 2 : 0} isAnimationActive={false} />
                <RTooltip
                  isAnimationActive={false}
                  wrapperStyle={{ zIndex: 1 }}
                  content={({ active, payload }) => {
                    const r = active && payload?.[0]?.payload;
                    return r ? <ChartTip title={r.label} rows={[[unit[1][0].toUpperCase() + unit[1].slice(1), `${plain(r.n)} (${r.share})`, r.fill]]} /> : null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </Box>
          <Box component="dl" sx={{ m: 0, flex: "1 1 230px", maxWidth: 420, display: "grid", gridTemplateColumns: `minmax(0, 1fr) auto auto${note ? " auto" : ""}`, columnGap: 1.5, rowGap: 1.5, alignItems: "center", fontSize: 14.5 }}>
            {parts.map((r) => (
              <Box key={r.label} sx={{ display: "contents" }}>
                <Stack component="dt" direction="row" sx={{ alignItems: "center", gap: 1, minWidth: 0 }}>
                  <Box sx={{ flexShrink: 0 }}>
                    <Swatch color={r.fill} />
                  </Box>
                  <Typography title={r.label} noWrap sx={{ fontSize: 14.5 }}>{r.label}</Typography>
                </Stack>
                <Box component="dd" sx={{ ...side, fontWeight: 500 }}>{plain(r.n)}</Box>
                <Box component="dd" sx={{ ...side, color: "text.secondary" }}>{r.share}</Box>
                {note && <Box component="dd" sx={{ ...side, color: "text.secondary" }}>{note(r)}</Box>}
              </Box>
            ))}
          </Box>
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
          <Box component={motion.li} key={s.label} initial={{ opacity: 0, scaleX: 0.7 }} whileInView={{ opacity: 1, scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08, ease: "easeOut" }} sx={{ position: "relative", height: 48, display: "flex", alignItems: "center", justifyContent: "center" }}>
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
