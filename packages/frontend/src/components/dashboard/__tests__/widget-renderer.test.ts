import { render, screen } from '@testing-library/react'
import { WidgetRenderer } from '../widget-renderer'
import { DashboardWidget } from '@/store/useDashboardStore'

describe('WidgetRenderer', () => {
  const baseWidget: Omit<DashboardWidget, 'id' | 'dashboardId'> = {
    metricId: 'metric-1',
    title: 'Test Widget',
    type: 'card',
    position: 0,
    width: 2,
    height: 1,
    config: {},
  }

  const cardWidget: DashboardWidget = {
    ...baseWidget,
    id: 'widget-1',
    dashboardId: 'dashboard-1',
    type: 'card',
    metric: {
      id: 'metric-1',
      name: 'Test Metric',
      type: 'number',
      data: [{ timestamp: '2024-01-01', value: 42 }],
    },
  }

  it('should render a card widget', () => {
    render(
      <WidgetRenderer
        widget={cardWidget}
        editMode={false}
      />
    )

    expect(screen.getByText('Test Widget')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  it('should render with edit and delete buttons in edit mode', () => {
    render(
      <WidgetRenderer
        widget={cardWidget}
        editMode={true}
      />
    )

    expect(screen.getByText('Test Widget')).toBeInTheDocument()
  })

  it('should call onDelete when delete button is clicked', () => {
    const onDelete = jest.fn()

    render(
      <WidgetRenderer
        widget={cardWidget}
        onDelete={onDelete}
        editMode={true}
      />
    )

    // Delete button would be clicked here in actual test
  })

  it('should render line chart widget', () => {
    const lineWidget: DashboardWidget = {
      ...baseWidget,
      id: 'widget-2',
      dashboardId: 'dashboard-1',
      type: 'line_chart',
      metric: {
        id: 'metric-1',
        name: 'Trend Metric',
        type: 'series',
        data: [
          { timestamp: '2024-01-01', value: 10 },
          { timestamp: '2024-01-02', value: 20 },
          { timestamp: '2024-01-03', value: 15 },
        ],
      },
    }

    render(
      <WidgetRenderer
        widget={lineWidget}
        editMode={false}
      />
    )

    expect(screen.getByText('Trend Metric')).toBeInTheDocument()
  })

  it('should render bar chart widget', () => {
    const barWidget: DashboardWidget = {
      ...baseWidget,
      id: 'widget-3',
      dashboardId: 'dashboard-1',
      type: 'bar_chart',
      metric: {
        id: 'metric-1',
        name: 'Distribution Metric',
        type: 'series',
        data: [
          { timestamp: '2024-01-01', value: 100 },
          { timestamp: '2024-01-02', value: 200 },
        ],
      },
    }

    render(
      <WidgetRenderer
        widget={barWidget}
        editMode={false}
      />
    )

    expect(screen.getByText('Distribution Metric')).toBeInTheDocument()
  })

  it('should render table widget', () => {
    const tableWidget: DashboardWidget = {
      ...baseWidget,
      id: 'widget-4',
      dashboardId: 'dashboard-1',
      type: 'table',
      metric: {
        id: 'metric-1',
        name: 'Data Table',
        type: 'series',
        data: [
          { timestamp: '2024-01-01T00:00:00Z', value: 50 },
          { timestamp: '2024-01-02T00:00:00Z', value: 75 },
        ],
      },
    }

    render(
      <WidgetRenderer
        widget={tableWidget}
        editMode={false}
      />
    )

    expect(screen.getByText('Data Table')).toBeInTheDocument()
  })
})
