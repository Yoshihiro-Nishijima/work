import type { Preview } from '@storybook/react'

import React, { Suspense } from 'react'
// MUI, Jotai対応
import { ThemeProvider } from '@mui/material/styles'
import  CssBaseline  from '@mui/material/CssBaseline'
import { mmiTheme } from '../src/routes'
import { Provider } from 'jotai'

// MUI, Jotai対応
export const decorators = [
  (Story) => (
    <ThemeProvider theme={mmiTheme}>
      <CssBaseline />
      <Provider>
        <Suspense>
          <Story />
        </Suspense>
      </Provider>
    </ThemeProvider>
  )
]

// msw起動処理
const { worker } = await import('../src/mocks/browser')
worker.start({
    // モックされていないAPIリクエストの警告抑制
    onUnhandledRequest: 'bypass'
});

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i
      },
      expanded: true,
    }
  }
}

export default preview
