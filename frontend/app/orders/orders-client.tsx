'use client';

import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
);

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL!;

type OrderItem = {
  id: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
};

type Order = {
  id: string;
  totalAmountCents: number;
  status: 'PENDING' | 'PAID' | 'FAILED';
  formattedAddress: string;
  createdAt: string;
  user: { email: string };
  items: OrderItem[];
};

type OrdersResponse = {
  data: Order[];
  total: number;
  page: number;
  pageSize: number;
};

function formatCents(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

function StatusBadge({ status }: { status: Order['status'] }) {
  const label = status;
  return <Badge>{label}</Badge>;
}

function CreateOrderInner({
  onCreated,
  onClose
}: {
  onCreated: () => void;
  onClose: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();

  const [addressInput, setAddressInput] = useState('');
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [formattedAddress, setFormattedAddress] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);

  const [itemName, setItemName] = useState('Test Product');
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(1000);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const scriptId = 'google-maps-script';
    if (document.getElementById(scriptId)) return;

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY}&libraries=places`;
    script.async = true;
    script.onload = () => {
      const input = document.getElementById(
        'address-input'
      ) as HTMLInputElement | null;
      if (input && (window as any).google?.maps?.places) {
        const autocomplete = new (window as any).google.maps.places.Autocomplete(
          input,
          { types: ['geocode'] }
        );
        autocomplete.addListener('place_changed', async () => {
          const place = autocomplete.getPlace();
          if (place.place_id) {
            setPlaceId(place.place_id);
            setAddressInput(place.formatted_address || place.name || '');
            try {
              const res = await axios.get(
                `${backendUrl}/google/place-details`,
                {
                  params: { placeId: place.place_id }
                }
              );
              setFormattedAddress(res.data.formattedAddress);
              setLat(res.data.lat);
              setLng(res.data.lng);
            } catch (e) {
              console.error(e);
              setError('Failed to fetch place details');
            }
          }
        });
      }
    };
    document.body.appendChild(script);
  }, []);

  const totalAmountCents = useMemo(
    () => quantity * unitPrice,
    [quantity, unitPrice]
  );

    const handleSubmit = async () => {
		if (!stripe || !elements) return;
		setError(null);

		// Fallback: if Google Places isn't working, allow manual address
		let finalPlaceId = placeId;
		let finalFormattedAddress = formattedAddress;
		let finalLat = lat;
		let finalLng = lng;

		if (
		  !finalPlaceId ||
		  !finalFormattedAddress ||
		  finalLat == null ||
		  finalLng == null
		) {
		  // No Google data – use manual address as a fallback
		  //if (!addressInput || addressInput.trim().length < 5) {
		  if (!addressInput || !addressInput.trim()) {
			setError('Please enter a valid address');
			return;
		  }

		  finalPlaceId = `manual-${Date.now()}`;
		  finalFormattedAddress = addressInput.trim();
		  finalLat = 0;  // dummy values
		  finalLng = 0;
		}

		const cardElement = elements.getElement(CardElement);
		if (!cardElement) {
		  setError('Card element not found');
		  return;
		}

		setIsSubmitting(true);
		try {
		  const { error: stripeError, paymentMethod } =
			await stripe.createPaymentMethod({
			  type: 'card',
			  card: cardElement
			});

		  if (stripeError || !paymentMethod) {
			setError(stripeError?.message || 'Stripe error');
			setIsSubmitting(false);
			return;
		  }

		  const me = await axios.get('/api/me');
		  const email = me.data.email;
		  const name = me.data.name;
		  const image = me.data.image;

		  await axios.post(`${backendUrl}/orders`, {
			email,
			customerName: name,
			customerImage: image,
			placeId: finalPlaceId,
			formattedAddress: finalFormattedAddress,
			lat: finalLat,
			lng: finalLng,
			items: [
			  {
				name: itemName,
				quantity,
				unitPriceCents: unitPrice
			  }
			],
			totalAmountCents,
			paymentMethodId: paymentMethod.id
		  });

		  onCreated();
		  onClose();
		} catch (e: any) {
		  console.error(e);
		  setError(e?.response?.data?.message || 'Failed to create order');
		} finally {
		  setIsSubmitting(false);
		}
	};


  return (
    <div className="space-y-3">
      <DialogHeader>
        <DialogTitle>Create Order</DialogTitle>
      </DialogHeader>

      <div className="space-y-1">
        <label className="text-xs font-medium">Address</label>
        <Input
          id="address-input"
          value={addressInput}
          onChange={(e) => setAddressInput(e.target.value)}
          placeholder="Start typing address..."
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="text-xs font-medium">Item name</label>
          <Input
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium">Quantity</label>
          <Input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
          />
        </div>
        <div>
          <label className="text-xs font-medium">Unit price (cents)</label>
          <Input
            type="number"
            min={0}
            value={unitPrice}
            onChange={(e) => setUnitPrice(parseInt(e.target.value, 10) || 0)}
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium">Card</label>
        <div className="rounded-md border px-3 py-2 text-sm">
          <CardElement />
        </div>
      </div>

      <div className="text-sm">
        Total: <span className="font-semibold">{formatCents(totalAmountCents)}</span>
      </div>

      {error && <div className="text-sm text-red-600">{error}</div>}

      <DialogFooter>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={!stripe || isSubmitting}>
          {isSubmitting ? 'Processing...' : 'Create & Pay'}
        </Button>
      </DialogFooter>
    </div>
  );
}

function CreateOrderModal({
  open,
  onOpenChange,
  onCreated
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Elements stripe={stripePromise}>
        <CreateOrderInner
          onCreated={onCreated}
          onClose={() => onOpenChange(false)}
        />
      </Elements>
    </Dialog>
  );
}

export default function OrdersClient() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await axios.get<OrdersResponse>(`${backendUrl}/orders`, {
        params: { search, page }
      });
      setOrders(res.data.data);
      setTotal(res.data.total);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchOrders();
  }, [page, search]);

  const maxPage = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Input
          placeholder="Search by email or address"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="max-w-sm"
        />
        <Button onClick={() => setShowCreate(true)}>Create Order</Button>
      </div>

      <div className="overflow-hidden rounded-xl border bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs font-semibold">
            <tr>
              <th className="px-4 py-2">ID</th>
              <th className="px-4 py-2">Customer</th>
              <th className="px-4 py-2">Address</th>
              <th className="px-4 py-2">Total</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t">
                <td className="px-4 py-2 max-w-xs truncate">{o.id}</td>
                <td className="px-4 py-2">{o.user.email}</td>
                <td className="px-4 py-2 max-w-xs truncate">
                  {o.formattedAddress}
                </td>
                <td className="px-4 py-2">{formatCents(o.totalAmountCents)}</td>
                <td className="px-4 py-2">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-4 py-2">
                  {new Date(o.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
            {!orders.length && !loading && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-6 text-center text-sm text-gray-500"
                >
                  No orders found
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-6 text-center text-sm text-gray-500"
                >
                  Loading...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span>
          Page {page} of {maxPage} (total {total})
        </span>
        <div className="flex gap-2">
          <Button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button
            disabled={page >= maxPage}
            onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
          >
            Next
          </Button>
        </div>
      </div>

      <CreateOrderModal
        open={showCreate}
        onOpenChange={setShowCreate}
        onCreated={fetchOrders}
      />
    </div>
  );
}
