import { GitHubCommit, GitHubFile } from '../types/github'
import { ChangeSource } from './github'

/** A made-up PR for trying out templates without a GitHub token or a PR at hand. */

const commit = (message: string) => ({ commit: { message } }) as GitHubCommit

const file = (filename: string, additions: number, deletions: number, patch: string) =>
  ({ filename, additions, deletions, patch }) as GitHubFile

export const SAMPLE_PR: ChangeSource = {
  base: 'main',
  head: 'fix/duplicate-orders',
  pr: null,
  commits: [
    commit('fix(checkout): prevent duplicate orders\n\nDouble-clicking "Pay" sent two requests. Disable the button while a request is running and send an idempotency key so the server can drop repeats.'),
    commit('feat(checkout): show shipping estimate before payment\n\nCustomers asked for the delivery date before they pay.'),
    commit('refactor(cart): move price formatting into a helper'),
    commit('chore: bump stripe to 17.4.0\n\nBREAKING: the minimum supported Node version is now 20.'),
  ],
  files: [
    file('src/checkout/PayButton.tsx', 18, 5, `@@ -8,11 +8,24 @@ export function PayButton({ cart }: Props) {
-  const onClick = () => submitOrder(cart)
+  const [pending, setPending] = useState(false)
+  const key = useRef(crypto.randomUUID())
+
+  const onClick = async () => {
+    if (pending) return
+    setPending(true)
+    try {
+      await submitOrder(cart, { idempotencyKey: key.current })
+    } finally {
+      setPending(false)
+    }
+  }`),
    file('src/checkout/ShippingEstimate.tsx', 34, 0, `@@ -0,0 +1,34 @@
+export function ShippingEstimate({ address }: Props) {
+  const { data, error } = useQuery(['estimate', address.zip], () => getEstimate(address))
+  if (error) return <p>We could not estimate delivery for this address.</p>
+  return <p>Arrives by {formatDate(data?.date)}</p>
+}`),
    file('server/orders/create.ts', 12, 2, `@@ -21,6 +21,16 @@ export async function createOrder(req: Request) {
+  const key = req.headers.get('Idempotency-Key')
+  const existing = key && (await db.orders.findByKey(key))
+  if (existing) return json(existing)`),
    file('src/cart/formatPrice.ts', 9, 0, `@@ -0,0 +1,9 @@
+export function formatPrice(cents: number, currency: string) {
+  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(cents / 100)
+}`),
    file('package.json', 2, 2, `@@ -5,7 +5,7 @@
-  "engines": { "node": ">=18" },
+  "engines": { "node": ">=20" },
-    "stripe": "16.12.0"
+    "stripe": "17.4.0"`),
  ],
}
