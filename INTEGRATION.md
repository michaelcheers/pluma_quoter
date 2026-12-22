# Pluma Quoter: website integration reference

## Embedding

```html
<iframe id="pluma-quoter"
        src="https://QUOTER-ADDRESS/index.html?embed=true&from=es&to=en&service=certified"
        title="Get an instant translation quote"
        style="width:100%; border:0; display:block; height:900px;"
        scrolling="no"></iframe>
```

`website-snippet.html` has a ready receiving script (resizing, scrolling and dataLayer pushes) that you can use or adapt.

Messages are only sent to `https://plumatranslations.com` and `https://www.plumatranslations.com`. A staging domain has to be added to `PARENT_ORIGINS` in `embed.js` before it will receive anything. On your side, accept messages only when `event.origin` is the quoter's address and `data.source === 'pluma-quoter'`.

## URL parameters

| Parameter | Accepted values | Default when missing or invalid |
|---|---|---|
| `embed` | `true` | Normal page layout |
| `from` | Language code from `app.js`, e.g. `es`, `en`, `de`, `it`, `fr`, `zh-yue` | Customer chooses |
| `to` | Language code, as above | Customer chooses |
| `service` | `certified`, `professional`, `notarized` | `certified` |
| `turnaround` | `standard`, `express` | `standard` |
| `doc` | Lower-case letters, digits and hyphens, up to 40 characters, e.g. `birth-certificate` | Not sent |
| `test` | Present (no value needed) | Live payments |

`doc` does not change the form or the price. It is passed along in analytics events as `document_type`.

## Messages sent to the parent page

Every message has `source: "pluma-quoter"` and one of these `type` values:

- `pluma:resize` with `height` in pixels, sent whenever the page height changes (uploads, error messages, quote shown, PayPal buttons, confirmation page).
- `pluma:scroll` with `top`, pixels from the top of the iframe that should be brought into view (Terms and Conditions window, confirmation page).
- `pluma:page` with `page: "confirmation"` when the confirmation page loads.
- `pluma:event` with `event` and `params`, described below.

## Events

| Event | Sent when |
|---|---|
| `quote_start` | The customer first changes any field |
| `document_upload` | Files are selected and processed |
| `quote_complete` | A valid automatic price is first shown |
| `generate_lead` | The server confirms it received a manual quote request |
| `begin_checkout` | The customer presses Pay Now |
| `purchase` | The server has captured the payment with PayPal and confirmed it |

Parameters, where they apply: `quote_id`, `service_type`, `source_language`, `target_language`, `turnaround`, `document_count`, `page_count`, `quote_mode` (`instant` or `manual`), `document_type`, `value` (service amount, without shipping or tax), `currency` (`CAD`), `shipping`, `tax`, `total_paid`, `transaction_id`, `items`. Test orders add `test_mode: true`.

No names, email addresses, phone numbers, file names, document content or payment details are ever included.

`purchase` is sent at most once per PayPal order: a refresh, a retry or a second callback for the same order does not send it again. `transaction_id` is the PayPal order ID.

### Sample payloads

```json
{ "source": "pluma-quoter", "type": "pluma:event", "event": "quote_start",
  "params": { "quote_id": "q_57b6b9f4a64d495e", "service_type": "certified",
    "source_language": "es", "target_language": "en", "turnaround": "standard",
    "document_type": "birth-certificate" } }

{ "source": "pluma-quoter", "type": "pluma:event", "event": "document_upload",
  "params": { "quote_id": "q_57b6b9f4a64d495e", "service_type": "certified",
    "source_language": "es", "target_language": "en", "turnaround": "standard",
    "document_count": 1, "page_count": 1, "quote_mode": "instant",
    "document_type": "birth-certificate", "page_count_detected": true } }

{ "source": "pluma-quoter", "type": "pluma:event", "event": "quote_complete",
  "params": { "quote_id": "q_57b6b9f4a64d495e", "service_type": "certified",
    "source_language": "es", "target_language": "en", "turnaround": "standard",
    "document_count": 1, "page_count": 1, "quote_mode": "instant",
    "document_type": "birth-certificate", "value": 75, "currency": "CAD", "shipping": 0 } }

{ "source": "pluma-quoter", "type": "pluma:event", "event": "generate_lead",
  "params": { "quote_id": "q_b91c3148c55541dc", "service_type": "certified",
    "source_language": "fr", "target_language": "en", "turnaround": "express",
    "document_count": 1, "page_count": 1, "quote_mode": "manual",
    "lead_type": "manual_quote", "manual_reason": "language" } }

{ "source": "pluma-quoter", "type": "pluma:event", "event": "begin_checkout",
  "params": { "quote_id": "q_57b6b9f4a64d495e", "service_type": "certified",
    "source_language": "es", "target_language": "en", "turnaround": "standard",
    "document_count": 1, "page_count": 1, "quote_mode": "instant",
    "document_type": "birth-certificate", "value": 75, "currency": "CAD", "shipping": 0,
    "items": [ { "item_id": "certified", "item_name": "Certified Translation",
      "item_variant": "standard", "price": 75, "quantity": 1 } ] } }

{ "source": "pluma-quoter", "type": "pluma:event", "event": "purchase",
  "params": { "quote_id": "q_57b6b9f4a64d495e", "service_type": "certified",
    "source_language": "es", "target_language": "en", "turnaround": "standard",
    "document_count": 1, "page_count": 1, "quote_mode": "instant",
    "document_type": "birth-certificate", "transaction_id": "5O190127TN364715T",
    "value": 75, "currency": "CAD", "shipping": 0, "tax": 0, "total_paid": 75,
    "items": [ { "item_id": "certified", "item_name": "Certified Translation",
      "item_variant": "standard", "price": 75, "quantity": 1 } ] } }
```

## Testing without a real payment

Add `&test` to the iframe address, for example `index.html?embed=true&test`. PayPal then runs in sandbox mode, so payments use PayPal's test accounts and no money moves. Events from test orders carry `test_mode: true` so you can filter them out in GA4. Test orders still send the usual order emails, so Pluma's inbox will receive one for each test.
