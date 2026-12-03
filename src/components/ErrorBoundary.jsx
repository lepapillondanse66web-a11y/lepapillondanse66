import { Component } from 'react'
import { withTranslation } from 'react-i18next'
import OrnateButton from './OrnateButton'

// Si algo falla al dibujar una página, se muestra un aviso con un botón para
// recargar, en lugar de dejar la pantalla vacía.
class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    const { t, children, silent } = this.props
    if (!this.state.failed) return children
    if (silent) return null // partes secundarias: si fallan, simplemente no se muestran
    return (
      <section className="block sky page-error" role="alert">
        <p className="info">{t('errors.page')}</p>
        <p className="center">
          <OrnateButton size="sm" onClick={() => window.location.reload()}>{t('errors.reload')}</OrnateButton>
        </p>
      </section>
    )
  }
}

export default withTranslation()(ErrorBoundary)
