import { useMemo, useState, type FormEvent } from 'react'
import { AGENCIES, WILAYAS, approvalStatus, type Agency } from '../data'
import { normalizeVin, decodeVin } from '../vin'
import type { Booking } from '../store'

const tone = { ok: 'bg-pine-light text-pine-dark', soon: 'bg-brass/15 text-brass', bad: 'bg-flag/10 text-flag' }

const SLOTS = ['08:30', '09:00', '10:00', '11:00', '13:30', '14:30', '15:30']

export default function Agencies({ bookings, onBooked, onCancel, presetVin }: { bookings: Booking[]; onBooked: (b: Booking) => void; onCancel: (id: string) => void; presetVin: string }) {
  const [wilaya, setWilaya] = useState('')
  const [sort, setSort] = useState<'rating' | 'name'>('rating')
  const [selected, setSelected] = useState<Agency | null>(null)
  const [toast, setToast] = useState('')

  const list = useMemo(() => {
    return AGENCIES.filter((a) => !wilaya || a.wilaya === wilaya).sort((a, b) => (sort === 'rating' ? b.rating - a.rating : a.name.localeCompare(b.name, 'ar')))
  }, [wilaya, sort])

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-3xl sm:text-4xl">احجز في وكالة مراقبة تقنية معتمدة</h1>
      <p className="mt-3 max-w-xl text-ink/70">نعرض فقط الوكالات المعتمدة من وزارة النقل مع تاريخ انتهاء اعتمادها. الحجز هنا للتنظيم، والفحص الرسمي يتم في الوكالة.</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <label className="flex items-center gap-2 text-sm">الولاية
          <select value={wilaya} onChange={(e) => setWilaya(e.target.value)} className="min-h-[44px] rounded-xl border border-ink/20 bg-white px-3">
            <option value="">كل الولايات</option>
            {WILAYAS.map((w) => <option key={w}>{w}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">الترتيب
          <select value={sort} onChange={(e) => setSort(e.target.value as 'rating' | 'name')} className="min-h-[44px] rounded-xl border border-ink/20 bg-white px-3">
            <option value="rating">الأعلى تقييمًا</option>
            <option value="name">الاسم</option>
          </select>
        </label>
      </div>

      {toast && <div role="status" className="mt-4 rounded-xl bg-pine-light p-3 text-pine-dark">{toast}</div>}

      {list.length === 0 ? (
        <p className="mt-8 rounded-xl bg-white p-6 text-ink/70 ring-1 ring-ink/10">لا توجد وكالات في هذه الولاية بعد. اختر ولاية قريبة.</p>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {list.map((a) => {
            const st = approvalStatus(a.approvalExpiry)
            const expired = st.tone === 'bad'
            return (
              <li key={a.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/10">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-lg leading-snug">{a.name}</h2>
                  <span className="shrink-0 rounded-lg bg-ink px-2 py-1 text-sm font-semibold text-white">★ {a.rating}</span>
                </div>
                <p className="mt-1 text-sm text-ink/70">{a.wilaya} — {a.address}</p>
                <p className="text-sm text-ink/70">وكالة {a.type} · {a.reviews} تقييمًا</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <span className={`rounded-full px-3 py-1 font-semibold ${tone[st.tone]}`}>{st.label}</span>
                  <span className="vin-mono text-xs text-ink/60">{a.approvalNo}</span>
                </div>
                <p className="mt-1 text-xs text-ink/60">ينتهي الاعتماد: {a.approvalExpiry}</p>
                <a
                  href={`tel:${a.phone.replace(/\s/g, '')}`}
                  className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-xl ring-1 ring-pine/30 text-sm font-semibold text-pine-dark transition hover:bg-pine-light active:scale-[.98]"
                  aria-label={`اتصل بـ ${a.name} على ${a.phone}`}
                >
                  <span aria-hidden="true">☎</span>
                  <span dir="ltr">{a.phone}</span>
                </a>
                <button
                  disabled={expired}
                  onClick={() => setSelected(a)}
                  className="mt-4 min-h-[44px] w-full rounded-xl bg-pine font-semibold text-white transition hover:bg-pine-dark active:scale-[.98] disabled:cursor-not-allowed disabled:bg-ink/20 disabled:text-ink/50"
                >
                  {expired ? 'الحجز غير متاح' : 'احجز موعدًا'}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {bookings.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-xl">مواعيدك</h2>
          <ul className="mt-3 space-y-2">
            {bookings.map((b) => (
              <li key={b.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-white p-4 text-sm ring-1 ring-ink/10">
                <span>
                  {AGENCIES.find((a) => a.id === b.agencyId)?.name}
                  {AGENCIES.find((a) => a.id === b.agencyId)?.phone && (
                    <a href={`tel:${AGENCIES.find((a) => a.id === b.agencyId)!.phone.replace(/\s/g, '')}`} className="ms-2 text-pine-dark underline underline-offset-2" dir="ltr">
                      {AGENCIES.find((a) => a.id === b.agencyId)!.phone}
                    </a>
                  )}
                </span>
                <span>{b.date} — {b.time}</span>
                <span className="vin-mono text-ink/60">{b.vin}</span>
                <button
                  type="button"
                  onClick={() => {
                    onCancel(b.id)
                    setToast('تم إلغاء الموعد.')
                  }}
                  className="min-h-[44px] rounded-lg px-3 text-flag ring-1 ring-flag/30 transition hover:bg-flag/10"
                  aria-label={`إلغاء الموعد يوم ${b.date} الساعة ${b.time}`}
                >
                  إلغاء
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {selected && (
        <BookingDialog
          agency={selected}
          presetVin={presetVin}
          bookings={bookings}
          onClose={() => setSelected(null)}
          onDone={(b) => {
            onBooked(b)
            setSelected(null)
            setToast(`تم حجز موعدك في ${selected.name} يوم ${b.date} الساعة ${b.time}.`)
          }}
        />
      )}
    </section>
  )
}

function BookingDialog({ agency, presetVin, bookings, onClose, onDone }: { agency: Agency; presetVin: string; bookings: Booking[]; onClose: () => void; onDone: (b: Booking) => void }) {
  const [vin, setVin] = useState(presetVin)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const now = new Date()
  const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const today = toISO(now)
  // أقصى تاريخ للحجز: 90 يومًا من اليوم
  const maxDate = toISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 90))

  // المواعيد المحجوزة في هذه الوكالة ليوم الحجز المختار
  const takenTimes = useMemo(
    () => new Set(bookings.filter((b) => b.agencyId === agency.id && b.date === date).map((b) => b.time)),
    [bookings, agency.id, date],
  )
  const freeTimes = SLOTS.filter((t) => !takenTimes.has(t))
  // أول موعد متاح يُختار تلقائيًا إذا كان الموعد الحالي محجوزًا
  const effTime = freeTimes.includes(time) ? time : (freeTimes[0] ?? '')

  function submit(e: FormEvent) {
    e.preventDefault()
    const er: Record<string, string> = {}
    const v = decodeVin(vin)
    if (!v.ok) er.vin = v.error
    const cleanVin = normalizeVin(vin)
    if (!date || date < today) er.date = 'اختر تاريخًا من اليوم فصاعدًا.'
    else if (date > maxDate) er.date = 'يمكن الحجز قبل 90 يومًا كحد أقصى.'
    if (date && new Date(`${date}T00:00:00`).getDay() === 5) er.date = 'الوكالة مغلقة يوم الجمعة. اختر يومًا آخر.'
    if (v.ok && date && bookings.some((b) => b.vin === cleanVin && b.date === date)) {
      er.vin = 'لديك موعد آخر بهذا الرقم في هذا اليوم.'
    }
    if (date && !effTime) er.time = 'لا توجد مواعيد متاحة في هذا اليوم. اختر يومًا آخر.'
    if (name.trim().length < 3) er.name = 'أدخل اسمك الكامل.'
    if (!/^0[567]\d{8}$/.test(phone.replace(/\s/g, ''))) er.phone = 'أدخل رقم هاتف جزائري صحيحًا، مثل 0550123456.'
    setErrors(er)
    if (Object.keys(er).length) return
    // تحقق نهائي من التضارب قبل الحفظ
    if (bookings.some((b) => b.agencyId === agency.id && b.date === date && b.time === effTime)) {
      setErrors({ time: 'هذا الموعد حُجز للتو. اختر موعدًا آخر.' })
      return
    }
    onDone({ id: crypto.randomUUID(), agencyId: agency.id, vin: cleanVin, date, time: effTime, name: name.trim(), phone, createdAt: new Date().toISOString() })
  }

  const field = 'mt-1 min-h-[44px] w-full rounded-xl border border-ink/20 bg-paper px-3'
  const err = (k: string) => errors[k] && <p role="alert" className="mt-1 text-sm text-flag">{errors[k]}</p>

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="حجز موعد" className="max-h-[92vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <h2 className="font-display text-xl">حجز في {agency.name}</h2>
        <label className="block text-sm">رقم VIN<input value={vin} maxLength={17} inputMode="text" autoComplete="off" spellCheck={false} onChange={(e) => setVin(e.target.value.toUpperCase().slice(0, 17))} className={`${field} vin-mono text-left`} />{err('vin')}</label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">التاريخ<input type="date" min={today} max={maxDate} value={date} onChange={(e) => setDate(e.target.value)} className={field} />{err('date')}</label>
          <label className="block text-sm">الساعة
            <select value={effTime} onChange={(e) => setTime(e.target.value)} disabled={!date} className={field}>
              {!date && <option value="">اختر التاريخ أولًا</option>}
              {date && SLOTS.map((t) => (
                <option key={t} value={t} disabled={takenTimes.has(t)}>
                  {t}{takenTimes.has(t) ? ' (محجوز)' : ''}
                </option>
              ))}
            </select>
            {err('time')}
          </label>
        </div>
        <label className="block text-sm">الاسم الكامل<input value={name} onChange={(e) => setName(e.target.value)} className={field} />{err('name')}</label>
        <label className="block text-sm">رقم الهاتف<input inputMode="numeric" autoComplete="tel" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="0550123456" className={`${field} text-left`} dir="ltr" />{err('phone')}</label>
        <div className="flex gap-3 pt-2">
          <button className="min-h-[48px] flex-1 rounded-xl bg-pine font-semibold text-white hover:bg-pine-dark">تأكيد الحجز</button>
          <button type="button" onClick={onClose} className="min-h-[48px] rounded-xl px-5 ring-1 ring-ink/20 hover:bg-paper">إلغاء</button>
        </div>
      </form>
    </div>
  )
}