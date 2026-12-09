

"use client";

import React, { useState } from "react";
import { z } from "zod";


const bvnSearchSchema = z
  .string()
  .trim()
  .regex(/^\d{11}$/, "BVN must be exactly 11 digits (numbers only).");

const countWords = (text: string) =>
  text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

const declarationFormSchema = z.object({
  declarationType: z.enum(["income", "business_expense"], {
    message:
      "Please select Personal Taxable Income or Day-to-Day Expenditures of Running a Business.",
  }),
  declarantName: z
    .string()
    .trim()
    .min(4, "Name must be at least 4 letters long.")
    .regex(
      /^[A-Za-z ]+$/,
      "Name can only contain letters and spaces (no numbers or symbols)."
    ),
  explanation: z
    .string()
    .trim()
    .refine(
      (val) => countWords(val) >= 5,
      "Explanation note must contain at least 5 words."
    ),
  confirmTruthful: z.literal(true, {
    message: "Please confirm that this declaration is accurate before saving.",
  }),
});

type PersonnelDeclaration = "undecided" | "income" | "business_expense";

type Transaction = {
  id: string;
  amount: number;
  daysHeld: number;
  spentInSmallChunks: boolean;
  isRepeatedPattern: boolean;
  observedSimilarCount: number;
};

type CitizenRecord = {
  bvn: string;
  fullName: string;
  age: number;
  address: string;
  phone: string;
  connectedBanks: string[];
  transactions: Transaction[];
};

type SortingTarget = {
  txId: string;
  amount: number;
};

type VerificationReceipt = {
  citizenName: string;
  bvn: string;
  txId: string;
  amount: number;
  categoryLabel: string;
  declarantName: string;
  explanation: string;
};

const TAX_EXEMPTION_LIMIT = 800000;

const CITIZEN_DATABASE: CitizenRecord[] = [
  {
    bvn: "22110000001",
    fullName: "Chinedu Okafor",
    age: 21,
    address: "Room 14, Mariere Hall, UNILAG, Lagos",
    phone: "0803 111 2201",
    connectedBanks: ["GTBank", "OPay"],
    transactions: [
      { id: "T1", amount: 400000, daysHeld: 5, spentInSmallChunks: true, isRepeatedPattern: false, observedSimilarCount: 1 },
      { id: "T2", amount: 350000, daysHeld: 3, spentInSmallChunks: true, isRepeatedPattern: false, observedSimilarCount: 2 },
    ],
  },
  {
    bvn: "22110000002",
    fullName: "Amina Yusuf",
    age: 34,
    address: "12 Aminu Kano Crescent, Wuse 2, Abuja",
    phone: "0809 222 3302",
    connectedBanks: ["Access Bank", "Zenith Bank", "Kuda"],
    transactions: [
      { id: "T3", amount: 1500000, daysHeld: 4, spentInSmallChunks: true, isRepeatedPattern: false, observedSimilarCount: 1 },
      { id: "T4", amount: 2000000, daysHeld: 2, spentInSmallChunks: true, isRepeatedPattern: false, observedSimilarCount: 2 },
    ],
  },
  {
    bvn: "22110000003",
    fullName: "Tunde Bakare",
    age: 42,
    address: "8 Admiralty Way, Lekki Phase 1, Lagos",
    phone: "0701 333 4403",
    connectedBanks: ["First Bank", "UBA", "Stanbic IBTC"],
    transactions: [
      { id: "T5", amount: 7000000, daysHeld: 3, spentInSmallChunks: true, isRepeatedPattern: false, observedSimilarCount: 1 },
      { id: "T6", amount: 5500000, daysHeld: 5, spentInSmallChunks: true, isRepeatedPattern: false, observedSimilarCount: 2 },
    ],
  },
  {
    bvn: "22110000004",
    fullName: "Ngozi Eze",
    age: 27,
    address: "45 Okpara Avenue, GRA, Enugu",
    phone: "0812 444 5504",
    connectedBanks: ["Fidelity Bank", "PalmPay"],
    transactions: [
      { id: "T7", amount: 1200000, daysHeld: 1, spentInSmallChunks: true, isRepeatedPattern: false, observedSimilarCount: 1 },
    ],
  },
  {
    bvn: "22110000005",
    fullName: "Ibrahim Musa",
    age: 38,
    address: "19 Sultan Road, Nassarawa GRA, Kano",
    phone: "0805 555 6605",
    connectedBanks: ["Zenith Bank", "Moniepoint"],
    transactions: [
      { id: "T8", amount: 900000, daysHeld: 0, spentInSmallChunks: true, isRepeatedPattern: true, observedSimilarCount: 3 },
      { id: "T9", amount: 1100000, daysHeld: 0, spentInSmallChunks: false, isRepeatedPattern: true, observedSimilarCount: 4 },
    ],
  },
  {
    bvn: "22110000006",
    fullName: "Zainab Abdullahi",
    age: 31,
    address: "24 Ahmadu Bello Way, Kaduna North, Kaduna",
    phone: "0802 666 7706",
    connectedBanks: ["First Bank", "Kuda"],
    transactions: [
      { id: "T10", amount: 1450000, daysHeld: 0, spentInSmallChunks: true, isRepeatedPattern: true, observedSimilarCount: 3 },
    ],
  },
  {
    bvn: "22110000007",
    fullName: "Emeka Nwosu",
    age: 45,
    address: "11 New Market Road, Onitsha, Anambra",
    phone: "0706 777 8807",
    connectedBanks: ["Access Bank", "UBA"],
    transactions: [
      { id: "T11", amount: 2500000, daysHeld: 0, spentInSmallChunks: false, isRepeatedPattern: true, observedSimilarCount: 5 },
    ],
  },
];

export default function FirsTaxCalculatorPage() {
  const [searchBvn, setSearchBvn] = useState("");
  const [selectedCitizen, setSelectedCitizen] = useState<CitizenRecord | null>(null);
  const [bvnError, setBvnError] = useState("");

  const [declarations, setDeclarations] = useState<
    Record<string, { choice: PersonnelDeclaration; reason: string }>
  >({});

  const [sortingTarget, setSortingTarget] = useState<SortingTarget | null>(null);
  const [declarationType, setDeclarationType] = useState("");
  const [declarantName, setDeclarantName] = useState("");
  const [explanation, setExplanation] = useState("");
  const [confirmTruthful, setConfirmTruthful] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [verificationReceipt, setVerificationReceipt] =
    useState<VerificationReceipt | null>(null);

  const handleBvnChange = (rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, "").slice(0, 11);
    setSearchBvn(digitsOnly);
    if (bvnError) setBvnError("");
  };

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setSortingTarget(null);
    setVerificationReceipt(null);

    const parsed = bvnSearchSchema.safeParse(searchBvn);
    if (!parsed.success) {
      setSelectedCitizen(null);
      setBvnError(parsed.error.issues[0].message);
      return;
    }

    const found = CITIZEN_DATABASE.find((person) => person.bvn === parsed.data);
    if (found) {
      setSelectedCitizen(found);
      setBvnError("");
    } else {
      setSelectedCitizen(null);
      setBvnError("BVN not found. Click one of the sample BVNs below to test.");
    }
  };

  const openSortForm = (tx: Transaction) => {
    const existing = declarations[tx.id];
    setSortingTarget({ txId: tx.id, amount: tx.amount });
    setDeclarationType(
      existing && existing.choice !== "undecided" ? existing.choice : ""
    );
    setDeclarantName("");
    setExplanation("");
    setConfirmTruthful(false);
    setFormErrors({});
  };

  const handleDeclarationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sortingTarget || !selectedCitizen) return;

    const parsed = declarationFormSchema.safeParse({
      declarationType,
      declarantName,
      explanation,
      confirmTruthful,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        nextErrors[String(issue.path[0])] = issue.message;
      });
      setFormErrors(nextErrors);
      return;
    }

    setDeclarations((prev) => ({
      ...prev,
      [sortingTarget.txId]: {
        choice: parsed.data.declarationType,
        reason: `${parsed.data.explanation} (Declared by: ${parsed.data.declarantName})`,
      },
    }));

    setVerificationReceipt({
      citizenName: selectedCitizen.fullName,
      bvn: selectedCitizen.bvn,
      txId: sortingTarget.txId,
      amount: sortingTarget.amount,
      categoryLabel:
        parsed.data.declarationType === "income"
          ? "Personal Taxable Income"
          : "Day-to-Day Expenditures of Running a Business",
      declarantName: parsed.data.declarantName,
      explanation: parsed.data.explanation,
    });

    setSortingTarget(null);
    setFormErrors({});
  };

  const classifyTransaction = (tx: Transaction) => {
    const saved = declarations[tx.id];
    const choice = saved?.choice ?? "undecided";

    if (tx.amount >= 30000 && tx.daysHeld >= 2 && tx.spentInSmallChunks) {
      return {
        status: "Confirmed Income",
        note: "Held 2+ days and spent in small chunks. Counts toward taxable income.",
        countsAsIncome: true,
        needsSorting: false,
        isActionRequired: false,
        patternLabel: `Pattern match count: ${tx.observedSimilarCount} (Confirmed)`,
      };
    }

    if (tx.amount >= 30000 && tx.daysHeld === 1) {
      return {
        status: "Possible Income",
        note: "Awaiting pattern spending — system is watching for another similar transaction before confirming.",
        countsAsIncome: false,
        needsSorting: false,
        isActionRequired: false,
        patternLabel: `Pattern watch counter: ${tx.observedSimilarCount} similar inflow(s) observed`,
      };
    }

    if (tx.amount >= 30000 && tx.daysHeld === 0 && tx.isRepeatedPattern) {
      if (choice === "income") {
        return {
          status: "Awaiting Declaration Verification",
          note: `Declared as Personal Taxable Income. ${saved.reason}`,
          countsAsIncome: true,
          needsSorting: true,
          isActionRequired: false,
          patternLabel: `Repeated fast-outflow count: ${tx.observedSimilarCount}`,
        };
      }

      if (choice === "business_expense") {
        return {
          status: "Awaiting Declaration Verification",
          note: `Declared as Day-to-Day Expenditures of Running a Business. ${saved.reason}`,
          countsAsIncome: false,
          needsSorting: true,
          isActionRequired: false,
          patternLabel: `Repeated fast-outflow count: ${tx.observedSimilarCount}`,
        };
      }

      return {
        status: "Action Required",
        note: "Personnel should be asked to declare if it’s income or day to day expenditures of running a business.",
        countsAsIncome: false,
        needsSorting: true,
        isActionRequired: true,
        patternLabel: `Repeated fast-outflow count: ${tx.observedSimilarCount}`,
      };
    }

    return {
      status: "Non-Taxable / Gift",
      note: "Does not meet taxable income pattern.",
      countsAsIncome: false,
      needsSorting: false,
      isActionRequired: false,
      patternLabel: `Pattern count: ${tx.observedSimilarCount}`,
    };
  };

  const calculateTaxSummary = (citizen: CitizenRecord) => {
    let totalMoneyIn = 0;
    let confirmedIncome = 0;

    citizen.transactions.forEach((tx) => {
      totalMoneyIn += tx.amount;
      const verdict = classifyTransaction(tx);
      if (verdict.countsAsIncome) {
        confirmedIncome += tx.amount;
      }
    });

    const exemptDeduction = Math.min(confirmedIncome, TAX_EXEMPTION_LIMIT);
    const taxableBalance = Math.max(0, confirmedIncome - TAX_EXEMPTION_LIMIT);

    let taxRate = 0;
    let bracketLabel = "Exempt (₦800,000 or less — e.g., student allowance or gift)";

    if (confirmedIncome <= TAX_EXEMPTION_LIMIT) {
      taxRate = 0;
    } else if (confirmedIncome < 1000000) {
      taxRate = 0;
      bracketLabel =
        "₦800,000 tax-free exemption applied (below ₦1,000,000 flat-tax tier)";
    } else if (confirmedIncome <= 10000000) {
      taxRate = 0.15;
      bracketLabel =
        "15% Flat Tax Rate (₦1M – ₦10M tier after ₦800,000 exemption deduction)";
    } else {
      taxRate = 0.25;
      bracketLabel =
        "25% Flat Tax Rate (Above ₦10M tier after ₦800,000 exemption deduction)";
    }

    const estimatedTax = Math.round(taxableBalance * taxRate);

    return {
      totalMoneyIn,
      confirmedIncome,
      exemptDeduction,
      taxableBalance,
      taxRate,
      estimatedTax,
      bracketLabel,
    };
  };

  const wordCount = countWords(explanation);

  return (
    <div className="bg-[#F5EEDB] text-black min-h-screen w-full flex flex-col">
   
      <header className="w-full bg-[#006B3F] text-white border-b-8 border-[#004D2D] shadow-sm">
        <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 py-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-emerald-100 font-semibold">
              <span className="inline-block w-3 h-3 bg-white border border-emerald-900" />
              <span>Federal Inland Revenue Service • Digital Assessment Portal</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              FIRS Tax Calculator
            </h1>
            <p className="text-sm text-emerald-50">
              National BVN Transaction Verification &amp; Personal Income Tax Assessment System
            </p>
          </div>

          <div className="bg-[#005834] border border-emerald-300/30 rounded-md px-5 py-3 text-xs sm:text-sm text-emerald-50 space-y-1">
            <p className="font-bold text-white">Statutory Tax Schedule</p>
            <p>Tax-Free Threshold: ₦800,000</p>
            <p>Rates: 15% (₦1M–₦10M) • 25% (Above ₦10M)</p>
          </div>
        </div>
      </header>

    
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 sm:px-10 py-8 space-y-8">
        {verificationReceipt ? (
          <section className="bg-white border-2 border-[#006B3F] rounded-lg shadow-sm p-8 max-w-3xl mx-auto my-6 space-y-6">
            <div className="border-b border-gray-200 pb-4 space-y-1">
              <p className="text-xs uppercase tracking-wider font-bold text-[#006B3F]">
                Awaiting Declaration Verification
              </p>
              <h2 className="text-2xl font-bold">
                Your local bank branch would be in contact with you to verify in 7-14 business days.
              </h2>
            </div>

            <div className="bg-white border border-gray-300 rounded-md p-5 text-sm space-y-2">
              <p><strong>Citizen Name:</strong> {verificationReceipt.citizenName}</p>
              <p><strong>BVN:</strong> {verificationReceipt.bvn}</p>
              <p><strong>Transaction Reference:</strong> {verificationReceipt.txId}</p>
              <p><strong>Declared Amount:</strong> ₦{verificationReceipt.amount.toLocaleString()}</p>
              <p><strong>Classification:</strong> {verificationReceipt.categoryLabel}</p>
              <p><strong>Declarant / Officer:</strong> {verificationReceipt.declarantName}</p>
              <p><strong>Supporting Note:</strong> {verificationReceipt.explanation}</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setVerificationReceipt(null)}
                className="bg-white text-black border-2 border-[#006B3F] font-semibold px-6 py-2.5 rounded-md hover:bg-gray-100 cursor-pointer"
              >
                Return to BVN Profile &amp; Tax Summary
              </button>
            </div>
          </section>
        ) : (
          <>
           
            <section className="bg-white border border-gray-300 rounded-lg shadow-xs p-6 sm:p-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <div>
                  <h2 className="text-xl font-bold">Citizen BVN Verification Lookup</h2>
                  <p className="text-xs sm:text-sm text-gray-600">
                    Enter an 11-digit Bank Verification Number to inspect linked bank inflows and compute tax liability.
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#006B3F]">
                  Digits Entered: {searchBvn.length} / 11
                </span>
              </div>

              <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  placeholder="Enter 11-digit BVN (e.g. 22110000005)"
                  value={searchBvn}
                  onChange={(e) => handleBvnChange(e.target.value)}
                  className="bg-white text-black border border-gray-400 px-4 py-3 rounded-md flex-1 text-base focus:outline-none focus:border-[#006B3F]"
                />
                <button
                  type="submit"
                  className="bg-white text-black border-2 border-[#006B3F] font-semibold px-8 py-3 rounded-md hover:bg-gray-100 cursor-pointer"
                >
                  Look Up
                </button>
              </form>

              <div className="pt-1 space-y-2">
                <p className="text-xs font-semibold text-gray-700">
                  Sample BVNs for Demonstration (Click to fill):
                </p>
                <div className="flex flex-wrap gap-2">
                  {CITIZEN_DATABASE.map((person) => (
                    <button
                      key={person.bvn}
                      type="button"
                      onClick={() => {
                        setSearchBvn(person.bvn);
                        setBvnError("");
                      }}
                      className="bg-white text-black border border-gray-300 px-3.5 py-1.5 rounded-md text-xs font-medium hover:bg-gray-100 cursor-pointer"
                    >
                      {person.bvn} • {person.fullName.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>

              {bvnError && (
                <p className="text-red-600 text-xs sm:text-sm font-semibold">
                  {bvnError}
                </p>
              )}
            </section>

         
            {selectedCitizen && (() => {
              const summary = calculateTaxSummary(selectedCitizen);

              return (
                <section className="bg-white border border-gray-300 rounded-lg shadow-xs p-6 sm:p-8 space-y-6">
                  {/* Profile Header */}
                  <div className="border-b border-gray-200 pb-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <h2 className="text-2xl font-bold">{selectedCitizen.fullName}</h2>
                      <span className="text-xs font-semibold border border-gray-300 px-3 py-1 rounded-full self-start">
                        Verified BVN Profile
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm text-gray-800 pt-1">
                      <p><strong>BVN:</strong> {selectedCitizen.bvn}</p>
                      <p><strong>Age:</strong> {selectedCitizen.age} years</p>
                      <p><strong>Phone:</strong> {selectedCitizen.phone}</p>
                      <p><strong>Address:</strong> {selectedCitizen.address}</p>
                    </div>
                    <p className="text-sm text-gray-800">
                      <strong>Connected Banks:</strong> {selectedCitizen.connectedBanks.join(", ")}
                    </p>
                  </div>

          
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white border border-gray-300 rounded-md p-5">
                      <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
                        Total Money Inflow
                      </p>
                      <p className="text-2xl font-bold mt-1">
                        ₦{summary.totalMoneyIn.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        Combined inflow across all linked banks
                      </p>
                    </div>

                    <div className="bg-white border border-gray-300 rounded-md p-5">
                      <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
                        Confirmed Income &amp; Taxable Base
                      </p>
                      <p className="text-2xl font-bold mt-1">
                        ₦{summary.confirmedIncome.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        After ₦{summary.exemptDeduction.toLocaleString()} allowance: ₦
                        {summary.taxableBalance.toLocaleString()} taxable
                      </p>
                    </div>

                    <div className="bg-white border border-gray-300 rounded-md p-5">
                      <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
                        Estimated Tax Payable
                      </p>
                      <p className="text-2xl font-bold mt-1">
                        ₦{summary.estimatedTax.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-700 mt-1">{summary.bracketLabel}</p>
                    </div>
                  </div>

                  {/* Inline Zod Declaration Form */}
                  {sortingTarget && (
                    <div className="bg-white border-2 border-[#006B3F] rounded-lg p-6 space-y-4">
                      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                        <div>
                          <h3 className="font-bold text-lg">
                            Declare Transaction {sortingTarget.txId} — ₦
                            {sortingTarget.amount.toLocaleString()}
                          </h3>
                          <p className="text-xs text-gray-600">
                            Name requires at least 4 letters (alphabets only); explanation requires at least 5 words.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSortingTarget(null)}
                          className="bg-white text-black border border-gray-400 px-3 py-1.5 rounded text-xs font-medium hover:bg-gray-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <form onSubmit={handleDeclarationSubmit} className="space-y-4 text-sm">
                        <div className="space-y-1">
                          <label className="block font-semibold">
                            1. Declaration Category
                          </label>
                          <select
                            value={declarationType}
                            onChange={(e) => setDeclarationType(e.target.value)}
                            className="bg-white text-black border border-gray-400 px-3 py-2.5 rounded-md w-full focus:outline-none focus:border-[#006B3F]"
                          >
                            <option value="">-- Select Classification --</option>
                            <option value="income">Personal Taxable Income</option>
                            <option value="business_expense">
                              Day-to-Day Expenditures of Running a Business
                            </option>
                          </select>
                          {formErrors.declarationType && (
                            <p className="text-red-600 text-xs font-medium">
                              {formErrors.declarationType}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label className="block font-semibold">
                            2. Full Name (At least 4 letters, alphabets only)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Bala Usman"
                            value={declarantName}
                            onChange={(e) => setDeclarantName(e.target.value)}
                            className="bg-white text-black border border-gray-400 px-3 py-2.5 rounded-md w-full focus:outline-none focus:border-[#006B3F]"
                          />
                          {formErrors.declarantName && (
                            <p className="text-red-600 text-xs font-medium">
                              {formErrors.declarantName}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="block font-semibold">
                              3. Explanation Note (Minimum 5 words)
                            </label>
                            <span className="text-xs text-gray-600">
                              Words: {wordCount} / 5
                            </span>
                          </div>
                          <textarea
                            rows={3}
                            placeholder="e.g. Funds were immediately used to restock POS cash float for customers"
                            value={explanation}
                            onChange={(e) => setExplanation(e.target.value)}
                            className="bg-white text-black border border-gray-400 px-3 py-2.5 rounded-md w-full focus:outline-none focus:border-[#006B3F]"
                          />
                          {formErrors.explanation && (
                            <p className="text-red-600 text-xs font-medium">
                              {formErrors.explanation}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={confirmTruthful}
                              onChange={(e) => setConfirmTruthful(e.target.checked)}
                              className="bg-white border border-gray-400"
                            />
                            <span>
                              I confirm this declaration is accurate for tax assessment records.
                            </span>
                          </label>
                          {formErrors.confirmTruthful && (
                            <p className="text-red-600 text-xs font-medium">
                              {formErrors.confirmTruthful}
                            </p>
                          )}
                        </div>

                        <button
                          type="submit"
                          className="bg-white text-black border-2 border-[#006B3F] font-semibold px-6 py-2.5 rounded-md hover:bg-gray-100 cursor-pointer"
                        >
                          Save Declaration
                        </button>
                      </form>
                    </div>
                  )}

               
                  <div className="space-y-3">
                    <h3 className="font-bold text-lg">Transaction Pattern Analysis</h3>
                    {selectedCitizen.transactions.map((tx) => {
                      const analysis = classifyTransaction(tx);

                      return (
                        <div
                          key={tx.id}
                          className="bg-white border border-gray-300 rounded-md p-5 text-sm space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                            <span>
                              Inflow ({tx.id}): ₦{tx.amount.toLocaleString()}
                            </span>
                            <span className="border border-gray-300 px-2.5 py-0.5 rounded text-xs">
                              {analysis.status}
                            </span>
                          </div>

                          <p className="text-gray-700 text-xs sm:text-sm">
                            <strong>Time in Account:</strong> {tx.daysHeld} day(s) |{" "}
                            <strong>Small Chunks:</strong> {tx.spentInSmallChunks ? "Yes" : "No"} |{" "}
                            <strong>Repeated Pattern:</strong> {tx.isRepeatedPattern ? "Yes" : "No"}
                          </p>

                          <p className="text-xs text-gray-600">{analysis.patternLabel}</p>
                          <p className="font-medium text-gray-900">
                            System Verdict: {analysis.note}
                          </p>

                          {analysis.needsSorting && (
                            <div className="pt-2 space-y-2">
                              <button
                                type="button"
                                onClick={() => openSortForm(tx)}
                                className="bg-white text-black border-2 border-[#006B3F] font-semibold px-4 py-1.5 rounded-md text-xs hover:bg-gray-100 cursor-pointer"
                              >
                                Click to Sort
                              </button>

                              {analysis.isActionRequired && (
                                <p className="text-xs text-red-700">
                                  **
                                  <em>
                                    failure to sort or declare income and expenditures by 20th of December may lead to legal actions and fines
                                  </em>
                                  **
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()}
          </>
        )}
      </main>

      {/* Full-Width Footer */}
      <footer className="w-full bg-white border-t border-gray-300 py-5 px-6 sm:px-10 text-xs text-gray-600">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>FIRS Tax Calculator • Federal Revenue Assessment Prototype</span>
        </div>
      </footer>
    </div>
  );
}