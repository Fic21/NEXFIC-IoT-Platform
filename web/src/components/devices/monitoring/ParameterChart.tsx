

"use client";



import { useMemo, useState } from "react";

import {

  Brush,

  CartesianGrid,

  Line,

  LineChart,

  ResponsiveContainer,

  Tooltip,

  XAxis,

  YAxis,

} from "recharts";

import type { HistoryPoint } from "@/lib/monitoring/types";

import { formatChartTime } from "@/lib/monitoring/formatters";



type Props = {

  points: HistoryPoint[];

  loading: boolean;

  parameterName: string;

  unit: string | null;

};



export default function ParameterChart({

  points,

  loading,

  parameterName,

  unit,

}: Props) {

  const chartData = useMemo(

    () =>

      points

        .map((point) => ({

          ...point,

          timestamp: new Date(point.recordedAt).getTime(),

          value: Number(point.value),

          timeLabel: formatChartTime(point.recordedAt),

        }))

        .filter(

          (point) =>

            Number.isFinite(point.timestamp) &&

            point.value !== null &&

            point.value !== undefined &&

            Number.isFinite(point.value),

        ),

    [points],

  );



  const [zoomRange, setZoomRange] = useState<{

    startIndex: number;

    endIndex: number;

  } | null>(null);



  const lastIndex = chartData.length - 1;



  const activeRange = zoomRange

    ? {

        startIndex: Math.max(0, Math.min(zoomRange.startIndex, lastIndex)),

        endIndex: Math.max(0, Math.min(zoomRange.endIndex, lastIndex)),

      }

    : {

        startIndex: 0,

        endIndex: lastIndex,

      };



  const visibleCount =

    activeRange.endIndex - activeRange.startIndex + 1;



  function zoomIn() {

    if (chartData.length < 3) return;



    const center = Math.floor(

      (activeRange.startIndex + activeRange.endIndex) / 2,

    );



    const newCount = Math.max(2, Math.floor(visibleCount / 1.5));



    const startIndex = Math.max(

      0,

      Math.min(

        lastIndex - newCount + 1,

        center - Math.floor(newCount / 2),

      ),

    );



    setZoomRange({

      startIndex,

      endIndex: Math.min(lastIndex, startIndex + newCount - 1),

    });

  }



  function zoomOut() {

    if (!zoomRange || chartData.length < 2) return;



    const center = Math.floor(

      (activeRange.startIndex + activeRange.endIndex) / 2,

    );



    const newCount = Math.min(

      chartData.length,

      Math.ceil(visibleCount * 1.5),

    );



    const startIndex = Math.max(

      0,

      Math.min(

        lastIndex - newCount + 1,

        center - Math.floor(newCount / 2),

      ),

    );



    const endIndex = Math.min(lastIndex, startIndex + newCount - 1);



    setZoomRange(

      startIndex === 0 && endIndex === lastIndex

        ? null

        : { startIndex, endIndex },

    );

  }



  function resetZoom() {

    setZoomRange(null);

  }



  function moveRange(direction: -1 | 1) {

    if (!zoomRange || visibleCount >= chartData.length) return;



    const shift = Math.max(1, Math.floor(visibleCount * 0.25));

    const startIndex = Math.max(

      0,

      Math.min(

        lastIndex - visibleCount + 1,

        activeRange.startIndex + direction * shift,

      ),

    );



    setZoomRange({

      startIndex,

      endIndex: Math.min(lastIndex, startIndex + visibleCount - 1),

    });

  }



  function handleBrushChange(range: {

    startIndex?: number;

    endIndex?: number;

  } | null) {

    if (

      !range ||

      range.startIndex === undefined ||

      range.endIndex === undefined

    ) {

      return;

    }



    if (range.startIndex === 0 && range.endIndex === lastIndex) {

      setZoomRange(null);

      return;

    }



    setZoomRange({

      startIndex: range.startIndex,

      endIndex: range.endIndex,

    });

  }



  return (

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">

        <div>

          <p className="text-sm font-bold text-slate-900">

            {parameterName || "Parameter History"}

          </p>



          <p className="mt-1 text-xs text-slate-400">

            Historical telemetry

            {unit ? ` · ${unit}` : ""}

          </p>

        </div>



        <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600">

          {points.length} data points

        </span>

      </div>



      {!loading && chartData.length > 0 && (

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

          <div className="flex flex-wrap items-center gap-2">

            <button

              type="button"

              onClick={zoomIn}

              disabled={visibleCount <= 2}

              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"

              title="Zoom in"

            >

              +

            </button>



            <button

              type="button"

              onClick={zoomOut}

              disabled={!zoomRange}

              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"

              title="Zoom out"

            >

              −

            </button>



            <button

              type="button"

              onClick={() => moveRange(-1)}

              disabled={!zoomRange || activeRange.startIndex === 0}

              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"

              title="Geser ke data lebih lama"

            >

              ←

            </button>



            <button

              type="button"

              onClick={() => moveRange(1)}

              disabled={!zoomRange || activeRange.endIndex === lastIndex}

              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"

              title="Geser ke data lebih baru"

            >

              →

            </button>



            <button

              type="button"

              onClick={resetZoom}

              disabled={!zoomRange}

              className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"

            >

              Reset Zoom

            </button>

          </div>



          <span className="text-xs text-slate-400">

            Menampilkan {visibleCount} dari {chartData.length} titik

          </span>

        </div>

      )}



      <div className="h-[360px] w-full">

        {loading ? (

          <div className="flex h-full items-center justify-center text-sm text-slate-400">

            Loading history...

          </div>

        ) : points.length === 0 ? (

          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">

            Belum ada data histori untuk parameter ini.

          </div>

        ) : (

          <ResponsiveContainer width="100%" height="100%">

            <LineChart

              data={chartData}

              margin={{ top: 10, right: 15, left: 0, bottom: 5 }}

            >

              <CartesianGrid

                stroke="#e2e8f0"

                strokeDasharray="4 4"

                vertical={false}

              />



              <XAxis

                dataKey="timestamp"

                type="number"

                scale="time"

                domain={[

                  chartData[activeRange.startIndex]?.timestamp ?? "dataMin",

                  chartData[activeRange.endIndex]?.timestamp ?? "dataMax",

                ]}

                tickFormatter={(value) =>

                  formatChartTime(new Date(value).toISOString())

                }

                tick={{ fontSize: 11, fill: "#94a3b8" }}

                axisLine={false}

                tickLine={false}

                minTickGap={35}

              />



              <YAxis

                width={65}

                tick={{ fontSize: 11, fill: "#94a3b8" }}

                axisLine={false}

                tickLine={false}

                domain={["auto", "auto"]}

              />



              <Tooltip

                labelFormatter={(value) =>

                  formatChartTime(new Date(Number(value)).toISOString())

                }

                formatter={(value) => [

                  `${Number(value).toLocaleString("id-ID")}${unit ? ` ${unit}` : ""}`,

                  parameterName,

                ]}

                contentStyle={{

                  borderRadius: 12,

                  border: "1px solid #e2e8f0",

                  fontSize: 12,

                }}

              />



              <Line

                type="monotone"

                dataKey="value"

                name={parameterName}

                stroke="#4f46e5"

                strokeWidth={2}

                dot={false}

                activeDot={{ r: 5 }}

                connectNulls={false}

                isAnimationActive={false}

              />





            </LineChart>

          </ResponsiveContainer>

        )}

      </div>



      {!loading && chartData.length > 2 && (

        <p className="mt-2 text-xs text-slate-400">

          Geser kedua pegangan pada area bawah grafik untuk memilih rentang

          data yang ingin diperbesar.

        </p>

      )}

    </section>

  );

}
