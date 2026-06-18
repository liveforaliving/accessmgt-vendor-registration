import React, { useState, useMemo } from "react";

/* ============================================================
   ACCESS MANAGEMENT GROUP — VENDOR REGISTRATION PROTOTYPE
   ============================================================
   This is a CLICK-THROUGH PROTOTYPE of the form logic only.
   Boxes marked "INTEGRATION POINT" represent where a real
   third-party service (EIN verification, payment processor,
   e-signature engine) would be wired in for production.
   Nothing here calls a real API, charges a card, or files
   anything with the IRS.
   ============================================================ */

// ---------- Static reference data ----------

const TAX_STRUCTURES = [
  "Sole Proprietorship",
  "Limited Liability Company",
  "C-Corporation",
  "S-Corporation",
  "Partnership",
  "Non-Profit",
];

const LLC_SUBTYPES = ["S-Corp", "C-Corp", "Partnership"];

const EMPLOYEE_COUNTS = ["1 (Owner-operator)", "2–5", "6–20", "21–50", "51–200", "200+"];

const DISTANCE_OPTIONS = ["0–25 miles", "0–50 miles", "0–100 miles", "County Wide", "State Wide"];

const STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY",
];

const TRADES = {
  "Air Conditioning & Cooling": ["Central Air", "Cooling Towers", "Chillers", "Refrigeration"],
  "Electrical": ["Commercial Wiring", "Low Voltage", "Generators", "Lighting Retrofit"],
  "Plumbing": ["Backflow Prevention", "Drain & Sewer", "Water Heaters", "Gas Line"],
  "General Contracting": ["Carpentry", "Drywall", "Painting", "Flooring"],
  "Landscaping & Grounds": ["Lawn Care", "Irrigation", "Snow Removal", "Tree Service"],
};

const POLICY_TYPES = [
  "General Liability",
  "Commercial Auto",
  "Umbrella Liability",
  "Worker's Comp",
  "Professional Liability",
];

const STATUS_STAGES = ["Draft", "Under Review", "Pending Payment", "Submitted"];

// ---------- Small shared UI atoms ----------

function FieldLabel({ children, required }) {
  return (
    <label className="block font-mono text-[11px] tracking-wide uppercase text-[#6b6459] mb-1.5">
      {children}
      {required && <span className="text-[#8B1E1E] ml-1">*</span>}
    </label>
  );
}

function TextInput(props) {
  const { className = "", ...rest } = props;
  return (
    <input
      {...rest}
      className={`w-full bg-[#FCFBF7] border border-[#D8D2C4] focus:border-[#C8743A] focus:ring-1 focus:ring-[#C8743A] outline-none rounded-sm px-3 py-2 text-[14px] text-[#2A2620] placeholder:text-[#B3AC9E] transition-colors ${className}`}
    />
  );
}

function Select({ children, className = "", ...rest }) {
  return (
    <select
      {...rest}
      className={`w-full bg-[#FCFBF7] border border-[#D8D2C4] focus:border-[#C8743A] focus:ring-1 focus:ring-[#C8743A] outline-none rounded-sm px-3 py-2 text-[14px] text-[#2A2620] appearance-none ${className}`}
    >
      {children}
    </select>
  );
}

function RadioPair({ name, value, onChange }) {
  return (
    <div className="flex gap-5 mt-1">
      {["Yes", "No"].map((opt) => (
        <label key={opt} className="flex items-center gap-2 text-[14px] text-[#2A2620] cursor-pointer">
          <span
            onClick={() => onChange(opt)}
            className={`w-4 h-4 rounded-full border flex items-center justify-center ${
              value === opt ? "border-[#C8743A]" : "border-[#B3AC9E]"
            }`}
          >
            {value === opt && <span className="w-2 h-2 rounded-full bg-[#C8743A]" />}
          </span>
          <span onClick={() => onChange(opt)}>{opt}</span>
        </label>
      ))}
    </div>
  );
}

function Checkbox({ checked, onChange, children }) {
  return (
    <label className="flex items-start gap-2.5 text-[13.5px] text-[#2A2620] cursor-pointer select-none">
      <span
        onClick={() => onChange(!checked)}
        className={`mt-0.5 w-4 h-4 flex-shrink-0 rounded-sm border flex items-center justify-center ${
          checked ? "bg-[#3A5A45] border-[#3A5A45]" : "border-[#B3AC9E] bg-[#FCFBF7]"
        }`}
      >
        {checked && (
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span onClick={() => onChange(!checked)}>{children}</span>
    </label>
  );
}

function SectionTitle({ eyebrow, title }) {
  return (
    <div className="mb-6">
      <div className="font-mono text-[11px] tracking-[0.15em] uppercase text-[#C8743A] mb-1">{eyebrow}</div>
      <h2 className="font-serif text-[26px] leading-tight text-[#1C1812]">{title}</h2>
    </div>
  );
}

function IntegrationFlag({ title, children }) {
  return (
    <div className="mt-3 border border-dashed border-[#C8743A] bg-[#FBF1E7] rounded-sm p-3.5">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#A8531F] bg-[#F3DEC4] px-1.5 py-0.5 rounded-sm">
          Integration Point
        </span>
        <span className="font-mono text-[11px] text-[#8B5A30]">{title}</span>
      </div>
      <p className="text-[12.5px] text-[#6b5238] leading-relaxed">{children}</p>
    </div>
  );
}

function Field({ children, span = 1 }) {
  return <div className={span === 2 ? "col-span-2" : "col-span-1"}>{children}</div>;
}

// ---------- Phase rail ----------

const PHASES = [
  { n: 1, label: "Company & Credentials" },
  { n: 2, label: "Business Metrics & Address" },
  { n: 3, label: "Service Footprint & Trades" },
  { n: 4, label: "Licensing & Insurance" },
  { n: 5, label: "Legal Execution" },
  { n: 6, label: "Registration Fee" },
];

function PhaseRail({ current, furthest, onJump, status }) {
  return (
    <div className="w-[260px] flex-shrink-0 bg-[#15241E] text-[#E7E2D5] flex flex-col">
      <div className="px-6 pt-7 pb-6 border-b border-[#2A3F36]">
        <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#7FA38C]">Access Management Group</div>
        <div className="font-serif text-[19px] mt-1 leading-snug">Vendor Registration</div>
      </div>

      <div className="flex-1 py-5">
        {PHASES.map((p) => {
          const active = p.n === current;
          const reachable = p.n <= furthest;
          return (
            <button
              key={p.n}
              disabled={!reachable}
              onClick={() => reachable && onJump(p.n)}
              className={`w-full text-left px-6 py-3.5 flex items-start gap-3 transition-colors ${
                active ? "bg-[#1F352B]" : reachable ? "hover:bg-[#1A2D24]" : "opacity-40 cursor-not-allowed"
              }`}
            >
              <span
                className={`font-mono text-[12px] mt-0.5 w-5 h-5 flex items-center justify-center rounded-full border flex-shrink-0 ${
                  active
                    ? "border-[#C8743A] text-[#C8743A]"
                    : p.n < current
                    ? "border-[#7FA38C] text-[#7FA38C] bg-transparent"
                    : "border-[#4A5C53] text-[#7A8B81]"
                }`}
              >
                {p.n < current ? "✓" : p.n}
              </span>
              <span className={`text-[13.5px] leading-snug ${active ? "text-[#F7F5EF]" : "text-[#AFA89A]"}`}>
                {p.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="px-6 py-5 border-t border-[#2A3F36]">
        <div className="font-mono text-[10px] tracking-[0.15em] uppercase text-[#7FA38C] mb-2">
          Application Status
        </div>
        <div className="flex flex-col gap-1.5">
          {STATUS_STAGES.map((s) => {
            const stageIdx = STATUS_STAGES.indexOf(s);
            const currentIdx = STATUS_STAGES.indexOf(status);
            const done = stageIdx < currentIdx;
            const isNow = s === status;
            return (
              <div key={s} className="flex items-center gap-2">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isNow ? "bg-[#C8743A]" : done ? "bg-[#7FA38C]" : "bg-[#3C4B43]"
                  }`}
                />
                <span
                  className={`text-[12px] font-mono ${
                    isNow ? "text-[#F0DAC2]" : done ? "text-[#9DB8A8]" : "text-[#5C6B62]"
                  }`}
                >
                  {s}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- Phase 1 ----------

function Phase1({ data, set }) {
  return (
    <>
      <SectionTitle eyebrow="Phase 1 of 6" title="Company Information & Credentials" />
      <p className="text-[13.5px] text-[#6b6459] mb-7 -mt-3 leading-relaxed">
        This section initiates the application and captures core corporate identity and tax
        infrastructure. The entity name you enter must exactly match Line 1 of your W-9.
      </p>

      <div className="grid grid-cols-2 gap-5">
        <Field>
          <FieldLabel required>Country</FieldLabel>
          <Select value={data.country} onChange={(e) => set({ country: e.target.value })}>
            <option>United States</option>
            <option>Canada</option>
          </Select>
        </Field>
        <Field />

        <Field span={2}>
          <FieldLabel required>Entity Name</FieldLabel>
          <TextInput
            placeholder="Exactly as shown on Line 1 of your W-9"
            value={data.entityName}
            onChange={(e) => set({ entityName: e.target.value })}
          />
        </Field>

        <Field span={2}>
          <FieldLabel>Business Name / DBA (optional)</FieldLabel>
          <TextInput value={data.dba} onChange={(e) => set({ dba: e.target.value })} />
        </Field>

        <Field>
          <FieldLabel required>Office Phone</FieldLabel>
          <TextInput
            placeholder="(###) ###-####"
            value={data.phone}
            onChange={(e) => set({ phone: formatPhone(e.target.value) })}
            maxLength={14}
          />
        </Field>
        <Field>
          <FieldLabel>Extension</FieldLabel>
          <TextInput value={data.ext} onChange={(e) => set({ ext: e.target.value })} />
        </Field>

        <Field>
          <FieldLabel required>Tax Structure</FieldLabel>
          <Select
            value={data.taxStructure}
            onChange={(e) =>
              set({
                taxStructure: e.target.value,
                llcType: e.target.value === "Limited Liability Company" ? data.llcType : "",
              })
            }
          >
            <option value="">Select...</option>
            {TAX_STRUCTURES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Field>

        {data.taxStructure === "Limited Liability Company" ? (
          <Field>
            <FieldLabel required>LLC Type</FieldLabel>
            <Select value={data.llcType} onChange={(e) => set({ llcType: e.target.value })}>
              <option value="">Select...</option>
              {LLC_SUBTYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field />
        )}

        <Field>
          <FieldLabel required>EIN (Tax ID)</FieldLabel>
          <TextInput
            placeholder="##-#######"
            value={data.ein}
            onChange={(e) => set({ ein: formatEIN(e.target.value) })}
            maxLength={10}
          />
        </Field>
      </div>

      {data.entityName && data.ein.length === 10 && (
        <IntegrationFlag title="EIN ↔ IRS Cross-Check (e.g. Tax1099 / TinCheck webhook)">
          In production, submitting this EIN and Entity Name triggers a real-time API call to a
          service like Tax1099 or TinCheck to confirm the name matches IRS records before the
          vendor can proceed. This prototype simulates a "match found" result below.
        </IntegrationFlag>
      )}
      {data.entityName && data.ein.length === 10 && (
        <div className="mt-2 flex items-center gap-2 text-[12.5px] text-[#3A5A45] font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-[#3A5A45]" /> Simulated match: entity name
          confirmed against IRS records
        </div>
      )}

      <div className="h-px bg-[#E3DCCB] my-7" />

      <h3 className="font-serif text-[18px] text-[#1C1812] mb-4">User Registration</h3>
      <div className="grid grid-cols-2 gap-5">
        <Field>
          <FieldLabel required>First Name</FieldLabel>
          <TextInput value={data.firstName} onChange={(e) => set({ firstName: e.target.value })} />
        </Field>
        <Field>
          <FieldLabel required>Last Name</FieldLabel>
          <TextInput value={data.lastName} onChange={(e) => set({ lastName: e.target.value })} />
        </Field>
        <Field span={2}>
          <FieldLabel required>Email Address</FieldLabel>
          <TextInput type="email" value={data.email} onChange={(e) => set({ email: e.target.value })} />
        </Field>
        <Field>
          <FieldLabel required>Password</FieldLabel>
          <TextInput type="password" value={data.password} onChange={(e) => set({ password: e.target.value })} />
          <PasswordMeter value={data.password} />
        </Field>
        <Field>
          <FieldLabel required>Confirm Password</FieldLabel>
          <TextInput
            type="password"
            value={data.confirmPassword}
            onChange={(e) => set({ confirmPassword: e.target.value })}
          />
          {data.confirmPassword && (
            <div
              className={`text-[11.5px] mt-1.5 font-mono ${
                data.confirmPassword === data.password ? "text-[#3A5A45]" : "text-[#8B1E1E]"
              }`}
            >
              {data.confirmPassword === data.password ? "Passwords match" : "Passwords do not match"}
            </div>
          )}
        </Field>
      </div>
    </>
  );
}

function formatPhone(v) {
  const d = v.replace(/\D/g, "").slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

function formatEIN(v) {
  const d = v.replace(/\D/g, "").slice(0, 9);
  if (d.length < 3) return d;
  return `${d.slice(0, 2)}-${d.slice(2)}`;
}

function PasswordMeter({ value }) {
  const checks = [
    { ok: value.length >= 8, label: "8+ characters" },
    { ok: /[A-Z]/.test(value), label: "Uppercase" },
    { ok: /[a-z]/.test(value), label: "Lowercase" },
    { ok: /[0-9]/.test(value), label: "Number" },
    { ok: /[^A-Za-z0-9]/.test(value), label: "Special character" },
  ];
  const score = checks.filter((c) => c.ok).length;
  if (!value) return null;
  return (
    <div className="mt-1.5">
      <div className="flex gap-1 mb-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full ${
              i < score
                ? score <= 2
                  ? "bg-[#8B1E1E]"
                  : score <= 4
                  ? "bg-[#C8743A]"
                  : "bg-[#3A5A45]"
                : "bg-[#E3DCCB]"
            }`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5">
        {checks.map((c) => (
          <span key={c.label} className={`text-[10.5px] font-mono ${c.ok ? "text-[#3A5A45]" : "text-[#B3AC9E]"}`}>
            {c.ok ? "✓" : "○"} {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------- Phase 2 ----------

function AddressBlock({ title, values, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-4 mt-3">
      <Field span={2}>
        <FieldLabel required>{title} — Street Address</FieldLabel>
        <TextInput value={values.street} onChange={(e) => onChange({ ...values, street: e.target.value })} />
      </Field>
      <Field span={2}>
        <FieldLabel>Address Line 2</FieldLabel>
        <TextInput value={values.line2} onChange={(e) => onChange({ ...values, line2: e.target.value })} />
      </Field>
      <Field>
        <FieldLabel required>City</FieldLabel>
        <TextInput value={values.city} onChange={(e) => onChange({ ...values, city: e.target.value })} />
      </Field>
      <Field>
        <FieldLabel required>State</FieldLabel>
        <Select value={values.state} onChange={(e) => onChange({ ...values, state: e.target.value })}>
          <option value="">Select...</option>
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      <Field>
        <FieldLabel required>Zip Code</FieldLabel>
        <TextInput value={values.zip} onChange={(e) => onChange({ ...values, zip: e.target.value })} />
      </Field>
    </div>
  );
}

function Phase2({ data, set }) {
  return (
    <>
      <SectionTitle eyebrow="Phase 2 of 6" title="Core Business Metrics & Addressing" />
      <p className="text-[13.5px] text-[#6b6459] mb-7 -mt-3 leading-relaxed">
        Operational details and locations, captured once your account details are verified.
      </p>

      <div className="grid grid-cols-2 gap-5 mb-7">
        <Field>
          <FieldLabel required>Number of Employees</FieldLabel>
          <Select value={data.employees} onChange={(e) => set({ employees: e.target.value })}>
            <option value="">Select...</option>
            {EMPLOYEE_COUNTS.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </Select>
        </Field>
        <Field>
          <FieldLabel required>Year Established</FieldLabel>
          <TextInput
            type="number"
            placeholder="e.g. 2014"
            value={data.yearEstablished}
            onChange={(e) => set({ yearEstablished: e.target.value })}
          />
        </Field>

        <Field>
          <FieldLabel required>Do you employ Sub-Contractors?</FieldLabel>
          <RadioPair value={data.subcontractors} onChange={(v) => set({ subcontractors: v })} />
        </Field>
        <Field>
          <FieldLabel required>Provide after-hours emergency services?</FieldLabel>
          <RadioPair value={data.emergencyServices} onChange={(v) => set({ emergencyServices: v })} />
        </Field>
        <Field>
          <FieldLabel required>Small Business / Minority Owned?</FieldLabel>
          <RadioPair value={data.minorityOwned} onChange={(v) => set({ minorityOwned: v })} />
        </Field>
      </div>

      <div className="h-px bg-[#E3DCCB] my-7" />

      <h3 className="font-serif text-[18px] text-[#1C1812] mb-1">Street Address</h3>
      <AddressBlock title="Street" values={data.streetAddress} onChange={(v) => set({ streetAddress: v })} />

      <div className="mt-6">
        <Checkbox
          checked={data.mailingSameAsStreet}
          onChange={(v) => set({ mailingSameAsStreet: v })}
        >
          My mailing address is the same as my street address.
        </Checkbox>
      </div>

      {!data.mailingSameAsStreet && (
        <div className="mt-5">
          <h3 className="font-serif text-[18px] text-[#1C1812] mb-1">Mailing Address</h3>
          <AddressBlock
            title="Mailing"
            values={data.mailingAddress}
            onChange={(v) => set({ mailingAddress: v })}
          />
        </div>
      )}

      <div className="mt-6">
        <Checkbox
          checked={data.remitSameAsMailing}
          onChange={(v) => set({ remitSameAsMailing: v })}
        >
          My remit-to address is the same as my mailing address.
        </Checkbox>
      </div>

      {!data.remitSameAsMailing && (
        <div className="mt-5">
          <h3 className="font-serif text-[18px] text-[#1C1812] mb-1">Remit-To Address</h3>
          <AddressBlock title="Remit" values={data.remitAddress} onChange={(v) => set({ remitAddress: v })} />
        </div>
      )}
    </>
  );
}

// ---------- Phase 3 ----------

function Phase3({ data, set }) {
  const toggleState = (st) => {
    const has = data.statesServiced.includes(st);
    set({
      statesServiced: has ? data.statesServiced.filter((s) => s !== st) : [...data.statesServiced, st],
    });
  };

  const toggleTrade = (category, sub) => {
    const key = `${category} — ${sub}`;
    const has = data.trades.includes(key);
    set({ trades: has ? data.trades.filter((t) => t !== key) : [...data.trades, key] });
  };

  return (
    <>
      <SectionTitle eyebrow="Phase 3 of 6" title="Service Footprint & Professional Trade Selections" />
      <p className="text-[13.5px] text-[#6b6459] mb-7 -mt-3 leading-relaxed">
        Matches vendors with specialized workflows based on geographic footprint and technical
        category.
      </p>

      <div className="grid grid-cols-2 gap-5 mb-3">
        <Field>
          <FieldLabel required>Service Area — Zip Code</FieldLabel>
          <TextInput value={data.serviceZip} onChange={(e) => set({ serviceZip: e.target.value })} />
        </Field>
        <Field>
          <FieldLabel required>Service Distance</FieldLabel>
          <Select value={data.serviceDistance} onChange={(e) => set({ serviceDistance: e.target.value })}>
            <option value="">Select...</option>
            {DISTANCE_OPTIONS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
        </Field>
      </div>

      <IntegrationFlag title="Geocoding / Service Area Mapping (Google Places API)">
        Production would auto-validate this zip and optionally draw the resulting radius on a
        map using Google Places or a geocoding add-on. Here, the zip is accepted as plain text.
      </IntegrationFlag>

      <div className="h-px bg-[#E3DCCB] my-7" />

      <h3 className="font-serif text-[18px] text-[#1C1812] mb-3">States Serviced</h3>
      <div className="grid grid-cols-8 gap-1.5 mb-2">
        {STATES.map((st) => {
          const sel = data.statesServiced.includes(st);
          return (
            <button
              key={st}
              onClick={() => toggleState(st)}
              className={`font-mono text-[11.5px] py-1.5 rounded-sm border transition-colors ${
                sel
                  ? "bg-[#3A5A45] border-[#3A5A45] text-white"
                  : "bg-[#FCFBF7] border-[#D8D2C4] text-[#6b6459] hover:border-[#C8743A]"
              }`}
            >
              {st}
            </button>
          );
        })}
      </div>
      <div className="text-[12px] text-[#9A938A] font-mono mb-7">
        {data.statesServiced.length} state{data.statesServiced.length !== 1 ? "s" : ""} selected
      </div>

      <div className="h-px bg-[#E3DCCB] my-7" />

      <h3 className="font-serif text-[18px] text-[#1C1812] mb-1">Trades Selection</h3>
      <p className="text-[12.5px] text-[#9A938A] mb-4">
        Select a category to reveal its micro-trades.
      </p>

      <div className="space-y-2">
        {Object.entries(TRADES).map(([category, subs]) => {
          const open = data.openCategory === category;
          const countSelected = subs.filter((s) => data.trades.includes(`${category} — ${s}`)).length;
          return (
            <div key={category} className="border border-[#D8D2C4] rounded-sm overflow-hidden">
              <button
                onClick={() => set({ openCategory: open ? null : category })}
                className="w-full flex items-center justify-between px-4 py-3 bg-[#FCFBF7] hover:bg-[#F5F1E6] transition-colors"
              >
                <span className="text-[14px] text-[#2A2620]">{category}</span>
                <span className="flex items-center gap-3">
                  {countSelected > 0 && (
                    <span className="font-mono text-[11px] text-[#3A5A45]">{countSelected} selected</span>
                  )}
                  <span className="text-[#9A938A] text-[12px]">{open ? "−" : "+"}</span>
                </span>
              </button>
              {open && (
                <div className="px-4 py-3 bg-white grid grid-cols-2 gap-2 border-t border-[#E3DCCB]">
                  {subs.map((sub) => (
                    <Checkbox
                      key={sub}
                      checked={data.trades.includes(`${category} — ${sub}`)}
                      onChange={() => toggleTrade(category, sub)}
                    >
                      {sub}
                    </Checkbox>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

// ---------- Phase 4 ----------

function Phase4({ data, set }) {
  const addAgent = () =>
    set({
      agents: [
        ...data.agents,
        { agency: "", agent: "", phone: "", email: "", policies: [] },
      ],
    });

  const updateAgent = (i, patch) => {
    const next = [...data.agents];
    next[i] = { ...next[i], ...patch };
    set({ agents: next });
  };

  const togglePolicy = (i, policy) => {
    const agent = data.agents[i];
    const has = agent.policies.includes(policy);
    updateAgent(i, {
      policies: has ? agent.policies.filter((p) => p !== policy) : [...agent.policies, policy],
    });
  };

  const removeAgent = (i) => set({ agents: data.agents.filter((_, idx) => idx !== i) });

  return (
    <>
      <SectionTitle eyebrow="Phase 4 of 6" title="Compliance Documentation" />
      <p className="text-[13.5px] text-[#6b6459] mb-7 -mt-3 leading-relaxed">
        Licensing and insurance rules are enforced before a vendor can be marked approved.
      </p>

      <h3 className="font-serif text-[18px] text-[#1C1812] mb-3">
        License Verification {data.trades.length > 0 && <span className="text-[#9A938A] text-[14px]">— for {data.trades.length} selected trade{data.trades.length !== 1 ? "s" : ""}</span>}
      </h3>

      {data.trades.length === 0 ? (
        <div className="text-[13px] text-[#9A938A] font-mono italic mb-7">
          No trades selected in Phase 3 — return there to enable license uploads.
        </div>
      ) : (
        <div className="space-y-2 mb-7">
          {data.trades.map((t) => (
            <div
              key={t}
              className="flex items-center justify-between border border-[#D8D2C4] rounded-sm px-4 py-3 bg-[#FCFBF7]"
            >
              <span className="text-[13.5px] text-[#2A2620]">{t}</span>
              <button
                onClick={() =>
                  set({
                    uploadedLicenses: { ...data.uploadedLicenses, [t]: !data.uploadedLicenses[t] },
                  })
                }
                className={`font-mono text-[11px] px-3 py-1.5 rounded-sm border transition-colors ${
                  data.uploadedLicenses[t]
                    ? "bg-[#3A5A45] border-[#3A5A45] text-white"
                    : "border-[#C8743A] text-[#C8743A] hover:bg-[#FBF1E7]"
                }`}
              >
                {data.uploadedLicenses[t] ? "✓ License attached" : "Upload or Assign License"}
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="h-px bg-[#E3DCCB] my-7" />

      <h3 className="font-serif text-[18px] text-[#1C1812] mb-3">Insurance Tracking</h3>

      <Checkbox
        checked={data.workCompExempt}
        onChange={(v) => set({ workCompExempt: v })}
      >
        I am exempt from providing Worker's Compensation Insurance.
      </Checkbox>

      {!data.workCompExempt && (
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel required>Worker's Comp Policy Number</FieldLabel>
            <TextInput value={data.workCompPolicy} onChange={(e) => set({ workCompPolicy: e.target.value })} />
          </Field>
        </div>
      )}

      <IntegrationFlag title="Automated COI Verification & Coverage Minimums">
        Production checks each uploaded Certificate of Liability Insurance against minimum
        coverage benchmarks (e.g. $1,000,000 per occurrence) via a tracking tool, or routes the
        file to a "Pending Review" queue for manual approval. This prototype only records that a
        document was attached, not its actual contents or coverage level.
      </IntegrationFlag>

      <div className="h-px bg-[#E3DCCB] my-7" />

      <div className="flex items-center justify-between mb-3">
        <h3 className="font-serif text-[18px] text-[#1C1812]">Insurance Agents</h3>
        <button
          onClick={addAgent}
          className="font-mono text-[11px] px-3 py-1.5 rounded-sm border border-[#C8743A] text-[#C8743A] hover:bg-[#FBF1E7] transition-colors"
        >
          + Add Insurance Agent
        </button>
      </div>

      {data.agents.length === 0 && (
        <div className="text-[13px] text-[#9A938A] font-mono italic">No agents added yet.</div>
      )}

      <div className="space-y-4">
        {data.agents.map((agent, i) => (
          <div key={i} className="border border-[#D8D2C4] rounded-sm p-4 bg-[#FCFBF7]">
            <div className="flex justify-between items-center mb-3">
              <span className="font-mono text-[11px] uppercase tracking-wide text-[#9A938A]">
                Agent {i + 1}
              </span>
              <button onClick={() => removeAgent(i)} className="text-[#8B1E1E] text-[11px] font-mono">
                Remove
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <TextInput
                placeholder="Agency Name"
                value={agent.agency}
                onChange={(e) => updateAgent(i, { agency: e.target.value })}
              />
              <TextInput
                placeholder="Agent Name"
                value={agent.agent}
                onChange={(e) => updateAgent(i, { agent: e.target.value })}
              />
              <TextInput
                placeholder="Phone"
                value={agent.phone}
                onChange={(e) => updateAgent(i, { phone: formatPhone(e.target.value) })}
              />
              <TextInput
                placeholder="Email"
                value={agent.email}
                onChange={(e) => updateAgent(i, { email: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {POLICY_TYPES.map((p) => (
                <Checkbox key={p} checked={agent.policies.includes(p)} onChange={() => togglePolicy(i, p)}>
                  {p}
                </Checkbox>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ---------- Phase 5 ----------

function Phase5({ data, set }) {
  return (
    <>
      <SectionTitle eyebrow="Phase 5 of 6" title="Legal Execution — W-9 & Vendor Agreements" />
      <p className="text-[13.5px] text-[#6b6459] mb-7 -mt-3 leading-relaxed">
        The transaction concludes with formal document execution.
      </p>

      <IntegrationFlag title="DocuSign / Adobe Sign Embedded Module">
        Production embeds a live DocuSign or Adobe Sign panel here, pre-filled with the Entity
        Name, EIN, and signer name already captured, producing a legally binding signature.
        This prototype shows a static stand-in document and a simple acknowledgment checkbox —
        it does not create a real, enforceable signature.
      </IntegrationFlag>

      <div className="mt-5 border border-[#D8D2C4] rounded-sm bg-white">
        <div className="bg-[#F5F1E6] px-4 py-2.5 border-b border-[#D8D2C4] font-mono text-[11px] uppercase tracking-wide text-[#6b6459]">
          Vendor Service Agreement — Preview
        </div>
        <div className="p-5 text-[13px] text-[#3A372E] leading-relaxed font-serif italic">
          This Vendor Service Agreement is entered into between Access Management Group and{" "}
          {data.companyName || "[Entity Name]"}, effective as of the date of countersignature,
          governing the terms under which Vendor will be engaged to perform services...
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5 mt-5">
        <Field span={2}>
          <FieldLabel required>Title / Role</FieldLabel>
          <TextInput
            placeholder="e.g. Owner, Office Manager"
            value={data.signerTitle}
            onChange={(e) => set({ signerTitle: e.target.value })}
          />
        </Field>
      </div>

      <div className="mt-4">
        <Checkbox checked={data.eSignConsent} onChange={(v) => set({ eSignConsent: v })}>
          I agree to use electronic records and signatures.
        </Checkbox>
      </div>

      {data.eSignConsent && (
        <div className="mt-4 border border-[#D8D2C4] rounded-sm p-4 bg-[#FCFBF7]">
          <FieldLabel>Signature</FieldLabel>
          <TextInput
            placeholder="Type full legal name to sign"
            value={data.signature}
            onChange={(e) => set({ signature: e.target.value })}
            className="font-serif italic text-[18px]"
          />
        </div>
      )}

      <div className="h-px bg-[#E3DCCB] my-7" />

      <h3 className="font-serif text-[18px] text-[#1C1812] mb-3">IRS Form W-9</h3>
      <div className="border border-[#D8D2C4] rounded-sm bg-white p-4">
        <div className="grid grid-cols-2 gap-3 text-[12.5px] font-mono">
          <div className="text-[#9A938A]">Name (Line 1)</div>
          <div className="text-[#2A2620]">{data.entityName || "—"}</div>
          <div className="text-[#9A938A]">Tax Classification</div>
          <div className="text-[#2A2620]">{data.taxStructure || "—"}</div>
          <div className="text-[#9A938A]">EIN</div>
          <div className="text-[#2A2620]">{data.ein || "—"}</div>
        </div>
      </div>
      <Checkbox checked={data.w9Signed} onChange={(v) => set({ w9Signed: v })}>
        <span className="mt-2 inline-block">I certify the above W-9 information is correct and sign electronically.</span>
      </Checkbox>
    </>
  );
}

// ---------- Phase 6 ----------

function Phase6({ data, set, onSubmit }) {
  return (
    <>
      <SectionTitle eyebrow="Phase 6 of 6" title="Registration Fee Collection" />
      <p className="text-[13.5px] text-[#6b6459] mb-7 -mt-3 leading-relaxed">
        Incomplete profiles cannot be processed until the application fee is settled.
      </p>

      <div className="border border-[#D8D2C4] rounded-sm bg-white">
        <div className="bg-[#F5F1E6] px-4 py-2.5 border-b border-[#D8D2C4] font-mono text-[11px] uppercase tracking-wide text-[#6b6459] flex justify-between">
          <span>Itemized Invoice</span>
          <button className="text-[#C8743A] underline">Download Invoice (PDF)</button>
        </div>
        <div className="p-4 flex justify-between text-[14px] text-[#2A2620]">
          <span>Access Management Group — Application Fee</span>
          <span className="font-mono">$150.00</span>
        </div>
      </div>

      <div className="mt-6 flex gap-2 border-b border-[#D8D2C4]">
        {["Credit Card", "US Bank Account (ACH)"].map((m) => (
          <button
            key={m}
            onClick={() => set({ paymentMethod: m })}
            className={`px-4 py-2.5 text-[13px] font-mono -mb-px border-b-2 transition-colors ${
              data.paymentMethod === m
                ? "border-[#C8743A] text-[#1C1812]"
                : "border-transparent text-[#9A938A]"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {data.paymentMethod === "Credit Card" ? (
        <div className="grid grid-cols-2 gap-4 mt-5">
          <Field span={2}>
            <FieldLabel required>Card Number</FieldLabel>
            <TextInput placeholder="•••• •••• •••• ••••" />
          </Field>
          <Field>
            <FieldLabel required>Expiration</FieldLabel>
            <TextInput placeholder="MM/YY" />
          </Field>
          <Field>
            <FieldLabel required>CVC</FieldLabel>
            <TextInput placeholder="•••" />
          </Field>
          <Field>
            <FieldLabel required>Billing Zip Code</FieldLabel>
            <TextInput />
          </Field>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 mt-5">
          <Field>
            <FieldLabel required>Routing Number</FieldLabel>
            <TextInput />
          </Field>
          <Field>
            <FieldLabel required>Account Number</FieldLabel>
            <TextInput />
          </Field>
          <Field span={2}>
            <Checkbox checked={data.achAuth} onChange={(v) => set({ achAuth: v })}>
              I authorize Access Management Group to debit the above bank account for the
              application fee.
            </Checkbox>
          </Field>
        </div>
      )}

      <IntegrationFlag title="Payment Processing (Stripe / Authorize.net / PayPal)">
        Production charges the card or initiates ACH debit via a real processor — Stripe is
        recommended, since it handles both card payments and Plaid-verified ACH in one
        integration. No card or bank data is collected, stored, or transmitted by this
        prototype.
      </IntegrationFlag>

      <button
        onClick={onSubmit}
        className="mt-7 w-full bg-[#1F352B] hover:bg-[#15241E] text-[#F7F5EF] font-mono text-[13px] uppercase tracking-wide py-3.5 rounded-sm transition-colors"
      >
        Submit Application
      </button>
    </>
  );
}

// ---------- Submitted screen ----------

function SubmittedScreen({ data }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center py-20">
      <div className="w-14 h-14 rounded-full border-2 border-[#3A5A45] flex items-center justify-center mb-5">
        <svg width="22" height="18" viewBox="0 0 22 18" fill="none">
          <path d="M2 9L8 15L20 2" stroke="#3A5A45" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h2 className="font-serif text-[26px] text-[#1C1812] mb-2">Application Submitted</h2>
      <p className="text-[13.5px] text-[#6b6459] max-w-[420px] leading-relaxed">
        {data.entityName || "Your company"}'s vendor application has been received and moved to{" "}
        <span className="font-mono text-[#C8743A]">Pending Review</span>. In production, your
        team would be notified once compliance documents and payment have cleared.
      </p>
      <div className="mt-6 font-mono text-[11px] text-[#9A938A] border border-[#D8D2C4] rounded-sm px-4 py-2 bg-[#FCFBF7]">
        Reference No. AMG-{Math.floor(100000 + Math.random() * 900000)}
      </div>
    </div>
  );
}

// ---------- Root ----------

const initialData = {
  // Phase 1
  country: "United States",
  entityName: "",
  dba: "",
  phone: "",
  ext: "",
  taxStructure: "",
  llcType: "",
  ein: "",
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  confirmPassword: "",
  // Phase 2
  employees: "",
  yearEstablished: "",
  subcontractors: "",
  emergencyServices: "",
  minorityOwned: "",
  streetAddress: { street: "", line2: "", city: "", state: "", zip: "" },
  mailingSameAsStreet: true,
  mailingAddress: { street: "", line2: "", city: "", state: "", zip: "" },
  remitSameAsMailing: true,
  remitAddress: { street: "", line2: "", city: "", state: "", zip: "" },
  // Phase 3
  serviceZip: "",
  serviceDistance: "",
  statesServiced: [],
  openCategory: null,
  trades: [],
  // Phase 4
  uploadedLicenses: {},
  workCompExempt: false,
  workCompPolicy: "",
  agents: [],
  // Phase 5
  signerTitle: "",
  eSignConsent: false,
  signature: "",
  w9Signed: false,
  // Phase 6
  paymentMethod: "Credit Card",
  achAuth: false,
};

function isPhaseComplete(phase, d) {
  switch (phase) {
    case 1:
      return (
        d.entityName &&
        d.phone.length === 14 &&
        d.taxStructure &&
        (d.taxStructure !== "Limited Liability Company" || d.llcType) &&
        d.ein.length === 10 &&
        d.firstName &&
        d.lastName &&
        d.email &&
        d.password.length >= 8 &&
        d.password === d.confirmPassword
      );
    case 2:
      return (
        d.employees &&
        d.yearEstablished &&
        d.subcontractors &&
        d.emergencyServices &&
        d.minorityOwned &&
        d.streetAddress.street &&
        d.streetAddress.city &&
        d.streetAddress.state &&
        d.streetAddress.zip
      );
    case 3:
      return d.serviceZip && d.serviceDistance && d.statesServiced.length > 0 && d.trades.length > 0;
    case 4:
      return (
        d.trades.every((t) => d.uploadedLicenses[t]) &&
        (d.workCompExempt || d.workCompPolicy) &&
        d.agents.length > 0
      );
    case 5:
      return d.signerTitle && d.eSignConsent && d.signature && d.w9Signed;
    case 6:
      return d.paymentMethod === "Credit Card" || d.achAuth;
    default:
      return false;
  }
}

export default function VendorRegistration() {
  const [phase, setPhase] = useState(1);
  const [furthest, setFurthest] = useState(1);
  const [data, setData] = useState(initialData);
  const [submitted, setSubmitted] = useState(false);

  const set = (patch) => setData((d) => ({ ...d, ...patch }));

  const status = useMemo(() => {
    if (submitted) return "Submitted";
    if (phase === 6) return "Pending Payment";
    if (phase >= 2) return "Under Review";
    return "Draft";
  }, [phase, submitted]);

  const complete = isPhaseComplete(phase, data);

  const goNext = () => {
    if (phase === 6) {
      setSubmitted(true);
      return;
    }
    const next = Math.min(6, phase + 1);
    setPhase(next);
    setFurthest((f) => Math.max(f, next));
  };

  const goBack = () => setPhase((p) => Math.max(1, p - 1));

  const jump = (n) => setPhase(n);

  return (
    <div className="flex h-[760px] w-full bg-[#EDE9DD] font-sans" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <style>{`
        .font-serif { font-family: 'Georgia', 'Times New Roman', serif; }
        .font-mono { font-family: 'IBM Plex Mono', 'Courier New', monospace; }
      `}</style>

      <PhaseRail current={phase} furthest={furthest} onJump={jump} status={status} />

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[640px] mx-auto px-12 py-12">
          {submitted ? (
            <SubmittedScreen data={data} />
          ) : (
            <>
              {phase === 1 && <Phase1 data={data} set={set} />}
              {phase === 2 && <Phase2 data={data} set={set} />}
              {phase === 3 && <Phase3 data={data} set={set} />}
              {phase === 4 && <Phase4 data={data} set={set} />}
              {phase === 5 && <Phase5 data={data} set={set} />}
              {phase === 6 && <Phase6 data={data} set={set} onSubmit={goNext} />}

              {phase < 6 && (
                <div className="flex justify-between items-center mt-10 pt-6 border-t border-[#D8D2C4]">
                  <button
                    onClick={goBack}
                    disabled={phase === 1}
                    className={`font-mono text-[12px] uppercase tracking-wide px-4 py-2 ${
                      phase === 1 ? "opacity-30 cursor-not-allowed text-[#9A938A]" : "text-[#6b6459] hover:text-[#1C1812]"
                    }`}
                  >
                    ← Back
                  </button>
                  <div className="flex items-center gap-3">
                    {!complete && (
                      <span className="text-[11.5px] font-mono text-[#9A938A]">
                        Complete required fields to continue
                      </span>
                    )}
                    <button
                      onClick={goNext}
                      disabled={!complete}
                      className={`font-mono text-[12px] uppercase tracking-wide px-5 py-2.5 rounded-sm transition-colors ${
                        complete
                          ? "bg-[#C8743A] hover:bg-[#B3632E] text-white"
                          : "bg-[#D8D2C4] text-[#A8A192] cursor-not-allowed"
                      }`}
                    >
                      Continue →
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
