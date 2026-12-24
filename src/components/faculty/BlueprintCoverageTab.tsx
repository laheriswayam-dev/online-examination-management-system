"use client";

import { useState, useEffect } from "react";
import { Layers, AlertTriangle, CheckCircle2, Plus, Edit2 } from "lucide-react";

interface BlueprintUnitItem {
  unit: string;
  targetMarks: number;
  actualMarks: number;
  targetMinQuestions: number;
  actualCount: number;
  isFulfilled: boolean;
}

interface BlueprintValidationResult {
  hasBlueprint: boolean;
  isCompliant: boolean;
  warnings: string[];
  blueprintTotalMarks?: number;
  currentTotalMarks: number;
  unitCoverage: BlueprintUnitItem[];
}

export default function BlueprintCoverageTab({
  examId,
  examTotalMarks,
}: {
  examId: string;
  examTotalMarks: number;
}) {
  const [validation, setValidation] = useState<BlueprintValidationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [units, setUnits] = useState<Array<{ unit: string; marks: number; minQuestions: number }>>([
    { unit: "Unit 1", marks: 15, minQuestions: 1 },
    { unit: "Unit 2", marks: 15, minQuestions: 1 },
    { unit: "Unit 3", marks: 10, minQuestions: 1 },
    { unit: "Unit 4", marks: 10, minQuestions: 1 },
  ]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchBlueprint = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/faculty/exams/${examId}/blueprint`);
      if (res.ok) {
        const data = await res.json();
        setValidation(data);
        if (data.unitCoverage && data.unitCoverage.length > 0) {
          setUnits(
            data.unitCoverage.map((u: BlueprintUnitItem) => ({
              unit: u.unit,
              marks: u.targetMarks,
              minQuestions: u.targetMinQuestions || 1,
            }))
          );
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlueprint();
  }, [examId]);

  const handleSaveBlueprint = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    const totalTarget = units.reduce((acc, u) => acc + Number(u.marks), 0);

    try {
      const res = await fetch(`/api/faculty/exams/${examId}/blueprint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitDistribution: units,
          totalMarks: totalTarget,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save blueprint.");

      setValidation(data.validation);
      setIsEditing(false);
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-xs text-[#75837B]">
        Auditing curricular blueprint syllabus compliance...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold text-[#163828] uppercase tracking-wider mb-1">
              <Layers className="w-4 h-4" />
              <span>Curricular Blueprint & Syllabus Balance</span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#18221D]">
              Examination Question Paper Blueprint Audit
            </h2>
            <p className="text-xs text-[#75837B] mt-0.5">
              Verifies question mark distributions across syllabus units (Target: {examTotalMarks} pts).
            </p>
          </div>

          <div className="flex items-center space-x-3">
            {validation?.isCompliant ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Blueprint Fully Compliant
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/20">
                <AlertTriangle className="w-3.5 h-3.5 mr-1" />
                Coverage Deficits Detected
              </span>
            )}

            <button
              onClick={() => setIsEditing(!isEditing)}
              className="px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FBF9F5] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5 mr-1 inline" />
              {isEditing ? "Close Editor" : "Configure Targets"}
            </button>
          </div>
        </div>

        {/* Warnings List */}
        {validation?.warnings && validation.warnings.length > 0 && (
          <div className="p-4 rounded-lg bg-[#B45309]/10 border border-[#B45309]/20 text-xs space-y-1">
            <span className="font-semibold text-[#B45309] block">
              Curricular Blueprint Compliance Notices:
            </span>
            <ul className="list-disc list-inside space-y-0.5 text-[#48544E]">
              {validation.warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Unit Coverage Table */}
        <div className="border border-[#E8E3DA] rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#FBF9F5] border-b border-[#E8E3DA] text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
              <tr>
                <th className="py-2.5 px-4">Syllabus Unit</th>
                <th className="py-2.5 px-4 text-center">Target Marks</th>
                <th className="py-2.5 px-4 text-center">Configured Marks</th>
                <th className="py-2.5 px-4 text-center">Questions Configured</th>
                <th className="py-2.5 px-4 text-center">Coverage Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3DA]">
              {validation?.unitCoverage && validation.unitCoverage.length > 0 ? (
                validation.unitCoverage.map((u) => (
                  <tr key={u.unit} className="hover:bg-[#FBF9F5]">
                    <td className="py-3 px-4 font-semibold text-[#18221D]">{u.unit}</td>
                    <td className="py-3 px-4 text-center font-mono">{u.targetMarks} pts</td>
                    <td className="py-3 px-4 text-center font-mono font-medium text-[#163828]">
                      {u.actualMarks} pts
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      {u.actualCount} (min {u.targetMinQuestions})
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                          u.isFulfilled
                            ? "bg-[#1B663E]/10 text-[#1B663E]"
                            : "bg-[#8C1D2F]/10 text-[#8C1D2F]"
                        }`}
                      >
                        {u.isFulfilled ? "Fulfilled" : "Deficient"}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#75837B]">
                    No unit targets configured yet. Click "Configure Targets" above to define unit mark distributions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Editor Modal / Panel */}
      {isEditing && (
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3">
            <h3 className="font-serif text-base font-semibold text-[#18221D]">
              Edit Curricular Blueprint Units
            </h3>
            <button
              type="button"
              onClick={() =>
                setUnits([...units, { unit: `Unit ${units.length + 1}`, marks: 10, minQuestions: 1 }])
              }
              className="text-xs text-[#163828] font-semibold flex items-center hover:underline"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Unit
            </button>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-[#8C1D2F]/10 border border-[#8C1D2F]/20 text-[#8C1D2F] rounded text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSaveBlueprint} className="space-y-4 text-xs">
            <div className="space-y-2">
              {units.map((u, idx) => (
                <div key={idx} className="flex items-center space-x-3 bg-[#FBF9F5] p-2.5 rounded border border-[#E8E3DA]">
                  <input
                    type="text"
                    value={u.unit}
                    onChange={(e) => {
                      const updated = [...units];
                      updated[idx].unit = e.target.value;
                      setUnits(updated);
                    }}
                    placeholder="Unit name"
                    className="flex-1 px-2.5 py-1 bg-white border border-[#E8E3DA] rounded font-medium text-xs"
                  />
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[#75837B] text-[11px]">Marks:</span>
                    <input
                      type="number"
                      min="1"
                      value={u.marks}
                      onChange={(e) => {
                        const updated = [...units];
                        updated[idx].marks = Number(e.target.value);
                        setUnits(updated);
                      }}
                      className="w-16 px-2 py-1 bg-white border border-[#E8E3DA] rounded font-mono text-xs"
                    />
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[#75837B] text-[11px]">Min Qs:</span>
                    <input
                      type="number"
                      min="1"
                      value={u.minQuestions}
                      onChange={(e) => {
                        const updated = [...units];
                        updated[idx].minQuestions = Number(e.target.value);
                        setUnits(updated);
                      }}
                      className="w-14 px-2 py-1 bg-white border border-[#E8E3DA] rounded font-mono text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setUnits(units.filter((_, i) => i !== idx))}
                    className="text-[#8C1D2F] hover:underline text-xs"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#E8E3DA]">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3.5 py-1.5 border border-[#E8E3DA] rounded text-xs text-[#75837B]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 bg-[#163828] hover:bg-[#1E4D38] text-white rounded text-xs font-medium shadow-sm transition-colors"
              >
                {saving ? "Saving..." : "Save Blueprint Targets"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
