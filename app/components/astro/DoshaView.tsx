"use client";

import type { Analysis } from "@/lib/astro/analysis";
import { AnalysisFrame, sevCls } from "./AnalysisShared";
import { Card, Notice } from "./shared";

function List({ a }: { a: Analysis }) {
  const present = a.doshas.filter((d) => d.present), absent = a.doshas.filter((d) => !d.present);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-[#8a2020] px-3 py-1 font-bold text-white">{present.length} present</span>
        <span className="rounded-full bg-green-100 px-3 py-1 font-bold text-green-800">{absent.length} not present</span>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {present.map((d) => (
          <Card key={d.id} title={d.hindi}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-extrabold text-[#3a1210]">{d.name}</h4>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${sevCls(d.severity)}`}>{d.severity}</span>
            </div>
            <p className="mt-2 text-sm">{d.reason}</p>
            {d.cancellation.length > 0 && <p className="mt-2 rounded-lg bg-green-50 p-2 text-sm text-green-900"><b>Reduces the effect:</b> {d.cancellation.join("; ")}.</p>}
            <p className="mt-2 text-xs font-bold uppercase tracking-wide text-[#8a2020]">Upay</p>
            <ul className="list-disc pl-5 text-sm">{d.remedies.map((r) => <li key={r}>{r}</li>)}</ul>
          </Card>
        ))}
      </div>
      {absent.length > 0 && (
        <Card title="Checked — not present">
          <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {absent.map((d) => <li key={d.id}><b>{d.name}</b> <span className="text-ink/50">· {d.reason}</span></li>)}
          </ul>
        </Card>
      )}
      <Notice kind="warn">Dosha rules differ between schools. Severity is a guide only; the astrologer’s judgement on the full chart decides what goes into the prescription.</Notice>
    </div>
  );
}

export function DoshaView() {
  return <AnalysisFrame submitLabel="Check Doshas" intro="Enter birth details to check Manglik, Kaal Sarp, Pitra, Guru Chandal, Grahan, Gand Mool, Sade Sati and more.">{(a) => <List a={a} />}</AnalysisFrame>;
}
