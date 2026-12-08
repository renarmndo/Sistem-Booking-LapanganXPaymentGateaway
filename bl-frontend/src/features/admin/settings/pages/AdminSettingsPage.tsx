import { useState, type FormEvent } from 'react'
import { PATHS } from '@/app/router/paths'
import { PageHeader } from '@/components/layout'
import { PageLoader } from '@/components/shared'
import { Button, Card, CardBody, CardHeader, FormField, Input } from '@/components/ui'
import { useAdminSettingLogs, useAdminSettings, useUpdateAdminSettings } from '../../hooks/useAdminOps'

const SETTING_DEFAULTS: Record<string, { label: string; value: string; description: string }> = {
  'booking.payment_ttl_minutes': {
    label: 'Batas Waktu Pembayaran (Menit)',
    value: '15',
    description: 'Batas waktu pembayaran booking online dalam menit',
  },
  'booking.max_days_ahead': {
    label: 'Batas Hari Pemesanan ke Depan',
    value: '30',
    description: 'Batas maksimal hari pemesanan ke depan',
  },
  'booking.slot_minutes': {
    label: 'Durasi per Slot (Menit)',
    value: '60',
    description: 'Durasi satu slot pemesanan dalam menit',
  },
  'booking.max_hours': {
    label: 'Maksimal Jam per Booking',
    value: '4',
    description: 'Maksimal durasi jam dalam satu transaksi booking',
  },
  'booking.max_pending_per_user': {
    label: 'Maksimal Booking Pending per User',
    value: '3',
    description: 'Batas maksimal booking pending per pengguna',
  },
}

const ACTIVE_SETTING_KEYS = Object.keys(SETTING_DEFAULTS)

function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function AdminSettingsPage() {
  const settingsQuery = useAdminSettings()
  const logsQuery = useAdminSettingLogs(20)
  const updateSettings = useUpdateAdminSettings()
  const [draft, setDraft] = useState<Record<string, string> | null>(null)

  if (settingsQuery.isLoading) {
    return <PageLoader label="Memuat pengaturan Noel Futsal..." />
  }

  const serverValues: Record<string, string> = {}
  ACTIVE_SETTING_KEYS.forEach((k) => {
    const found = (settingsQuery.data ?? []).find((s) => s.setting_key === k)
    serverValues[k] = found?.setting_value ?? SETTING_DEFAULTS[k].value
  })
  const values = draft ?? serverValues
  const logs = logsQuery.data ?? []

  const patch = (key: string, val: string) => {
    setDraft({ ...values, [key]: val })
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const payload = ACTIVE_SETTING_KEYS.map((key) => ({
      key,
      value: values[key] ?? SETTING_DEFAULTS[key].value,
      description: SETTING_DEFAULTS[key].description,
    }))
    updateSettings.mutate(payload, {
      onSuccess: () => setDraft(null),
    })
  }

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Pengaturan Operasional Noel Futsal"
        subtitle="Atur batas waktu pembayaran, kuota pemesanan, dan pantau riwayat perubahannya."
        breadcrumbs={[
          { label: 'Dashboard', to: PATHS.ADMIN_DASHBOARD },
          { label: 'Pengaturan' },
        ]}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <h2 className="font-display text-base font-bold text-ink">
              Aturan Pemesanan &amp; Pembayaran
            </h2>
          </CardHeader>
          <CardBody className="grid gap-4 sm:grid-cols-2">
            {ACTIVE_SETTING_KEYS.map((key) => (
              <FormField key={key} label={SETTING_DEFAULTS[key].label} htmlFor={key}>
                <Input
                  id={key}
                  type="number"
                  min={1}
                  value={values[key]}
                  onChange={(e) => patch(key, e.target.value)}
                />
              </FormField>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-display text-base font-bold text-ink">
              Ketentuan Pembayaran &amp; Non-Refund
            </h2>
          </CardHeader>
          <CardBody>
            <div className="rounded-md bg-surface-alt p-3.5 text-xs text-fg-muted">
              <p className="font-semibold text-ink">Kebijakan Aktif Noel Futsal:</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  Pelanggan dapat memilih <strong>Full Payment (100%)</strong> atau{' '}
                  <strong>DP 50%</strong> saat checkout.
                </li>
                <li>
                  Untuk <strong>DP 50%</strong>, pelunasan sisa 50% wajib dilakukan paling lambat{' '}
                  <strong>H-1 jam / 30 menit sebelum jadwal main</strong> di kasir.
                </li>
                <li>
                  Booking yang sudah dibayar <strong>tidak dapat dibatalkan</strong> dan{' '}
                  <strong>tidak ada pengembalian dana (non-refundable)</strong>.
                </li>
              </ul>
            </div>
          </CardBody>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" loading={updateSettings.isPending}>
            Simpan Pengaturan
          </Button>
        </div>
      </form>

      <Card>
        <CardHeader>
          <h2 className="font-display text-base font-bold text-ink">
            Riwayat Perubahan Pengaturan
          </h2>
        </CardHeader>
        <CardBody>
          {logsQuery.isLoading ? (
            <p className="text-xs text-fg-muted">Memuat riwayat perubahan...</p>
          ) : logs.length === 0 ? (
            <p className="text-xs text-fg-muted">Belum ada perubahan pengaturan yang tercatat.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line text-fg-muted">
                    <th className="py-2 pr-3 font-semibold">Waktu</th>
                    <th className="py-2 pr-3 font-semibold">Pengaturan</th>
                    <th className="py-2 pr-3 font-semibold">Perubahan Nilai</th>
                    <th className="py-2 font-semibold">Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap py-2 pr-3 text-fg-muted">
                        {formatTimestamp(log.created_at)}
                      </td>
                      <td className="py-2 pr-3 font-medium text-ink">
                        {SETTING_DEFAULTS[log.setting_key]?.label ?? log.setting_key}
                      </td>
                      <td className="py-2 pr-3 font-mono">
                        <span className="text-fg-muted">{log.old_value ?? '—'}</span>
                        {' → '}
                        <span className="font-semibold text-ink">{log.new_value}</span>
                      </td>
                      <td className="py-2 text-ink">{log.actor_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  )
}

export default AdminSettingsPage
