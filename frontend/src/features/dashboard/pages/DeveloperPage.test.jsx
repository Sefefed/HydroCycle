import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import DeveloperPage from './DeveloperPage.jsx'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('DeveloperPage', () => {
  it('uses the admin key only in the protected request header', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ entries: [] }),
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<DeveloperPage />)

    fireEvent.change(screen.getByLabelText('Backend admin key'), { target: { value: 'test-admin-key' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Load protected log' }).closest('form'))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toContain('/api/telemetry/raw-log?limit=20')
    expect(url).not.toContain('test-admin-key')
    expect(options.headers['x-admin-key']).toBe('test-admin-key')
  })
})
