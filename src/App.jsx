import { BrowserRouter } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import AppRoutes from './routes/AppRoutes';

function App() {
  return <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><CartProvider><WishlistProvider><AppRoutes /></WishlistProvider></CartProvider></BrowserRouter>;
}

export default App;

