// Error boundary: catches rendering errors so one broken component
// does not crash the whole app. (Error boundaries must be class components.)
import { Component } from 'react';
import { CircleAlert, RefreshCw, Home } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unknown error' };
  }

  componentDidCatch(error, info) {
    // In a real app this would go to a monitoring service
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  componentDidUpdate(prevProps) {
    // reset when the route changes
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="state state--error" role="alert" style={{ minHeight: '50vh' }}>
        <div className="state__icon"><CircleAlert aria-hidden="true" /></div>
        <h3>This part of the page could not be shown</h3>
        <p>Please reload the page. If the problem continues, contact support.</p>
        <div className="row row--wrap" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}><RefreshCw aria-hidden="true" /> Reload page</button>
          <a className="btn btn--secondary" href="/"><Home aria-hidden="true" /> Go home</a>
        </div>
      </div>
    );
  }
}
