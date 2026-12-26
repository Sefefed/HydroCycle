import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'jest-axe'
import CalculatorPage from './CalculatorPage.jsx'

describe('CalculatorPage', () => {
  it('shows a recommendation after a valid calculation', () => {
    render(<CalculatorPage />)

    fireEvent.submit(document.getElementById('calculator-form'))

    expect(screen.getByText('32')).toBeInTheDocument()
    expect(screen.getByText('Pipe size comparison')).toBeInTheDocument()
    expect(screen.getByText(/Based on: Q 20 L\/min/i)).toBeInTheDocument()
  })

  it('keeps calculation steps collapsed until requested', () => {
    render(<CalculatorPage />)

    fireEvent.submit(document.getElementById('calculator-form'))
    const summary = screen.getByText(/Show calculation steps/)
    const details = summary.closest('details')

    expect(details).not.toHaveAttribute('open')
    fireEvent.click(summary)
    expect(details).toHaveAttribute('open')
  })

  it('shows inline errors and does not calculate invalid input', () => {
    render(<CalculatorPage />)

    fireEvent.change(screen.getByLabelText('Target flow rate'), { target: { value: '0' } })
    fireEvent.submit(document.getElementById('calculator-form'))

    expect(screen.getByText('Target flow rate must be greater than 0 and no more than 1000 L/min.')).toBeInTheDocument()
    expect(screen.getByText('Check the highlighted inputs')).toBeInTheDocument()
    expect(screen.queryByText('Pipe size comparison')).not.toBeInTheDocument()
  })

  it('renders design warnings for a long pipe route', () => {
    render(<CalculatorPage />)

    fireEvent.change(screen.getByLabelText('Pipe length'), { target: { value: '600' } })
    fireEvent.submit(document.getElementById('calculator-form'))

    expect(screen.getByText(/Pipe length exceeds 500 m/i)).toBeInTheDocument()
  })

  it('has no serious accessibility violations on the calculator page', async () => {
    const { container } = render(<CalculatorPage />)

    expect(await axe(container)).toHaveNoViolations()
  })
})
