import { Link } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';
import { EmptyState } from '../components/Loader';

export default function NotFound() {
  return (
    <div className="container">
      <EmptyState icon={MapPinOff} title="Page not found" text="The page you are looking for does not exist.">
        <Link to="/" className="btn btn-primary">Go home</Link>
      </EmptyState>
    </div>
  );
}
