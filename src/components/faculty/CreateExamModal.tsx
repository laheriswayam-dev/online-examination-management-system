"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";

export default function CreateExamModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    courseCode: "CS301",
    courseTitle: "Distributed Systems & Consensus Protocols",
    department: "Department of Computer Science & Engineering",
    title: "CS301 End-Semester Examination — Distributed Consensus",
    description: "Evaluates distributed partitioning, Raft leader election, Paxos quorums, and Byzantine fault recovery.",
    durationMinutes: 60,
    startWindow: new Date().toISOString().slice(0, 16),
    endWindow: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    totalMarks: 50,
    passMarks: 20,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          startWindow: new Date(formData.startWindow).toISOString(),
          endWindow: new Date(formData.endWindow).toISOString(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create examination.");
        setLoading(false);
        return;
      }

      setOpen(false);
      router.push(`/faculty/exams/${data.exam.id}`);
      router.refresh();
    } catch {
      setError("An unexpected network error occurred.");
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center px-4 py-2 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-sm font-medium transition-colors shadow-sm cursor-pointer"
      >
        <Plus className="w-4 h-4 mr-1.5" />
        Schedule New Examination
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-xl w-full p-6 shadow-2xl relative my-8">
            <button
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-[#75837B] hover:text-[#18221D] p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-[#E8E3DA] pb-3 mb-5">
              <h2 className="font-serif text-xl font-semibold text-[#18221D]">
                Configure New Examination
              </h2>
              <p className="text-xs text-[#75837B] mt-0.5">
                Set course alignment, duration limits, and institutional passing thresholds.
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded bg-[#8C1D2F]/10 border border-[#8C1D2F]/30 text-[#8C1D2F] text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Course Code
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.courseCode}
                    onChange={(e) =>
                      setFormData({ ...formData, courseCode: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Course Title
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.courseTitle}
                    onChange={(e) =>
                      setFormData({ ...formData, courseTitle: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                  Examination Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                  Department
                </label>
                <input
                  type="text"
                  required
                  value={formData.department}
                  onChange={(e) =>
                    setFormData({ ...formData, department: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="360"
                    required
                    value={formData.durationMinutes}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        durationMinutes: parseInt(e.target.value, 10),
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Total Marks
                  </label>
                  <input
                    type="number"
                    min="10"
                    required
                    value={formData.totalMarks}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        totalMarks: parseFloat(e.target.value),
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Passing Threshold
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.passMarks}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        passMarks: parseFloat(e.target.value),
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded focus:bg-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Start Window
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.startWindow}
                    onChange={(e) =>
                      setFormData({ ...formData, startWindow: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded focus:bg-white font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    End Window
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.endWindow}
                    onChange={(e) =>
                      setFormData({ ...formData, endWindow: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded focus:bg-white font-mono text-xs"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E8E3DA] flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 border border-[#E8E3DA] rounded text-sm text-[#48544E] hover:bg-[#F5F1EA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[#163828] hover:bg-[#1E4D38] text-white rounded text-sm font-medium disabled:opacity-50"
                >
                  {loading ? "Initializing Baseline Rules…" : "Create & Open Studio"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
