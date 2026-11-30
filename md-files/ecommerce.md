# WooCommerce Chatbot Features

This documentation provides a detailed explanation of all features provided by the chatbot's WooCommerce integration.

## SETUP

1. In WordPress: WooCommerce → Settings → Advanced → REST API → Add key. Permissions: **Read**.
2. In ICS: Chatbots → (your chatbot) → Settings → **Your store** → turn on **My business runs on WooCommerce**.
3. Paste the store URL (https only), consumer key and consumer secret, then **Test connection** and **Save**.

Nothing store-related runs while the toggle is off. The consumer secret is stored encrypted
(`STORE_CREDENTIALS_KEY`, or a key derived from `JWT_SECRET`) and is never sent back to the browser.
Changing the store URL or key clears the saved secret, so it can never be sent to a different site.

How it works: one small model call sorts each message into order / product / other
(`classifyStoreIntent` in `lib/store-catalog.ts`); the REST client is `lib/woocommerce.ts`.
An order is shown only after the visitor gives its billing email (plus the last 4 digits of the
phone or the PIN code to list several orders). Lookups are rate limited per visitor. If the store
can't be reached, the bot says so and offers a person instead of guessing.

---

## PRODUCT SEARCH FEATURES

### 1. AI-Powered Product Search

The chatbot automatically detects product search intent from user messages and performs product searches.

#### Features:
- **Intent Classification**: AI automatically detects if the user is searching for products
- **Pre-filter**: Prevents unnecessary API calls for non-product related messages (greetings, general questions)
- **Keyword Extraction**: Extracts product keywords from messages
- **Alternative Keywords**: Tries alternative keywords if initial search fails

#### Supported Search Methods:

##### a) Simple Product Search
```
User: "do you have sweaters"
Chatbot: Shows products
```

##### b) Category-Based Search
```
User: "products in electronics category"
Chatbot: Shows only products in the electronics category
```

##### c) Price Range Filtering
```
User: "laptop between 500-1000 INR"
Chatbot: Shows products within the specified price range
```

##### d) On Sale Products
```
User: "show discounted products"
Chatbot: Shows only discounted/promotional products
```

##### e) Sorting Options
- **Popularity**: "bestsellers", "popular products", "bestseller"
- **Price**: "cheapest", "sort by price"
- **Date**: "new products", "recently added"
- **Rating**: "highest rated"

---

### 2. Product Display

Found products are displayed in a modern and user-friendly card format.

#### Structured Format:
AI displays products in this format:
```
[PRODUCT_START]
NAME: Product Name
PRICE: 299.99 INR
STOCK: In Stock
DESCRIPTION: Product description
LINK: https://store.com/product/product
IMAGE: https://store.com/image.jpg
[PRODUCT_END]
```

#### Information Displayed on Product Cards:
- **Product Name**: Full product name
- **Price**: Regular price and sale price (if available)
- **Stock Status**: In Stock / Out of Stock (with emoji)
- **Description**: Product description (truncated)
- **Link**: Product page link
- **Image**: Product image
- **SKU**: Product SKU code (if available)
- **Category**: Product category (if available)
- **Sale Badge**: "SALE" badge for discounted products

#### Special Features:
- **Sale Price Display**: Both regular and sale prices shown for discounted products
- **Stock Status**: Stock status displayed with colors and emoji
- **Image Fallback**: Placeholder shown if image fails to load
- **Responsive Design**: Mobile and desktop compatible

---

## ORDER TRACKING FEATURES

### 1. Order Tracking

The chatbot allows users to query and track their orders.

#### Supported Query Methods:

##### a) Order Number Query
```
User: "where is my order #12345?"
Chatbot: Shows order details
```

##### b) Email Query
```
User: "my orders with test@example.com"
Chatbot: Shows all orders for that email
```

##### c) Combined Query
```
User: "2611 admin@example.com"
Chatbot: Searches by both order number and email
```

#### AI Intent Detection:
- AI detects order tracking intent from user messages
- Email and order number are automatically extracted

#### Order Information Displayed:

##### Structured Format:
```
[ORDER_START]
ORDER_NUMBER: #12345
STATUS: Processing
DATE: 2024-12-05
TOTAL: 299.99 INR
TRACKING: TR123456789
DELIVERY: 2024-12-10
ITEMS:
- Product Name x1 (299.99 INR)
- Another Product x2 (199.99 INR)
[ORDER_END]
```

##### Detailed Information:
- **Order Number**: In #12345 format
- **Order Status**: Processing, Completed, Cancelled, etc.
- **Order Date**: Creation date
- **Total Amount**: With currency
- **Tracking Number**: Shown if available
- **Estimated Delivery Date**: Shown if available
- **Order Items**: For each product:
  - Product name
  - Quantity
  - Unit price
  - Total price
  - SKU (if available)
  - Image (if available)
- **Customer Information**: Name, email, phone
- **Address Information**: Billing and shipping address
- **Payment Method**: Credit card, cash, etc.
- **Shipping Method**: Shipping company and method
- **Discount**: Shown if available

#### Special Features:
- **Multiple Orders**: All orders shown when queried by email (limit: 5)
- **Order Status Mapping**: Technical statuses converted to user-friendly language
- **Date Formatting**: Dates displayed in readable format
- **Error Handling**: User notified if order not found

---

## AI FEATURES

### 1. Intent Classification

AI detects the intent of user messages:

#### Product Query Detection:
- Product search intent is detected
- Non-product related messages are filtered
- Greetings, general questions, order queries do not trigger product search

#### Order Query Detection:
- Order tracking intent is detected
- Email and order number are extracted
- Does not conflict with product search

### 2. Keyword Extraction

#### Supported Features:
- **Primary Keywords**: Main product keywords
- **Alternative Keywords**: Alternative search terms
- **Price Range**: Min-max price range
- **Category Filter**: Category filter
- **On Sale Filter**: Discounted product filter
- **Order By**: Sorting preference

### 3. Context Management

#### Conversation History:
- Last 3 messages are checked
- Messages after product display are analyzed
- Distinguishes between follow-up questions and new product searches

---

## USER INTERFACE FEATURES

### 1. Product Cards

#### Design Features:
- Modern card design
- Responsive layout
- Hover effects
- Sale badge (for discounted products)
- Stock status indicator (colored)

#### Interactive Features:
- **View Product Button**: Redirects to product page
- **Image Click**: Opens product page when image is clicked
- **External Link**: Opens in new tab

### 2. Order Cards

#### Design Features:
- Detailed order card
- Status badge (status indicator)
- Item list
- Tracking number highlight

#### Information Organization:
- Important information at top
- Details below
- Readable format

---

## USAGE EXAMPLES

### Product Search Examples:

```
User: "do you have laptops?"
Chatbot: Shows laptop products

User: "phone between 500-1000 INR"
Chatbot: Shows phones within the specified price range

User: "discounted products in electronics category"
Chatbot: Shows discounted products in electronics category

User: "bestselling products"
Chatbot: Shows products sorted by popularity
```

### Order Tracking Examples:

```
User: "where is my order #12345?"
Chatbot: Shows order details

User: "my orders with test@example.com"
Chatbot: Shows all orders for that email

User: "2611 admin@example.com"
Chatbot: Searches by both order number and email
```

---

## FUTURE FEATURES

### Recommended Features:
1. **Category Listing**: List all categories
2. **Product Detail Query**: Detailed product information by SKU/ID
3. **Product Comparison**: Compare two products
4. **Shipping Calculator**: Calculate shipping costs
5. **Coupon Validation**: Validate coupon codes
6. **Product Reviews**: Show product reviews
7. **Favorites**: Favorite products list
8. **Stock Notification**: Notify when back in stock

---

## CONCLUSION

This chatbot is a comprehensive e-commerce assistant for WooCommerce stores. It provides users with an excellent shopping experience through AI-powered product search and order tracking features.

**Main Advantages:**
- AI-powered smart search
- Natural language processing
- Modern and user-friendly interface
- Comprehensive order tracking
- Secure and performant

---

*Last Updated: 2024-12-05*
