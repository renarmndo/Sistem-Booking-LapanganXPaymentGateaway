import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'

describe('Modal', () => {
  it('renders dialog when open and closes on Escape or close button', () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="Konfirmasi">
        <p>Isi modal</p>
      </Modal>,
    )

    expect(screen.getByRole('dialog', { name: 'Konfirmasi' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Tutup dialog' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('keeps focus inside form input when parent re-renders with inline onClose on every keystroke', () => {
    function FormInsideModal() {
      const [open, setOpen] = useState(true)
      const [name, setName] = useState('')
      return (
        <Modal open={open} onClose={() => setOpen(false)} title="Buat Akun">
          <input
            aria-label="Nama Lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Modal>
      )
    }

    render(<FormInsideModal />)
    const input = screen.getByLabelText('Nama Lengkap')
    input.focus()
    expect(document.activeElement).toBe(input)

    fireEvent.change(input, { target: { value: 'B' } })
    expect(document.activeElement).toBe(input)

    fireEvent.change(input, { target: { value: 'Budi' } })
    expect(document.activeElement).toBe(input)
    expect(input).toHaveValue('Budi')
  })
})
