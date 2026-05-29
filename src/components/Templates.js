export const TEMPLATES = {
  flowchart: {
    name: "Microservices Checkout Flow",
    icon: "GitBranch",
    code: `graph TD
    %% Core Style Config
    classDef client fill:#3b82f6,stroke:#1d4ed8,stroke-width:2px,color:#fff;
    classDef gateway fill:#8b5cf6,stroke:#6d28d9,stroke-width:2px,color:#fff;
    classDef service fill:#10b981,stroke:#047857,stroke-width:2px,color:#fff;
    classDef db fill:#f59e0b,stroke:#b45309,stroke-width:2px,color:#fff;
    classDef queue fill:#ec4899,stroke:#be185d,stroke-width:2px,color:#fff;

    subgraph ClientLayer["Client & Edge Layer"]
        web["🌐 React Web App"]:::client
        mobile["📱 iOS/Android App"]:::client
        cdn["⚡ Edge CDN & Assets"]:::client
        gateway["🛡️ API Gateway (Reverse Proxy)"]:::gateway
    end

    subgraph AuthLayer["Identity & Session"]
        authService["🔐 Auth Service"]:::service
        sessionDb[("💾 Redis Session Store")]:::db
    end

    subgraph CheckoutLayer["Order Processing Engine"]
        checkoutService["🛒 Checkout Orchestrator"]:::service
        cartService["🛍️ Cart Service"]:::service
        catalogService["📦 Catalog Service"]:::service
        orderDb[("🗄️ Orders DB (Postgres)")]:::db
    end

    subgraph PaymentLayer["Financial & Billing"]
        paymentService["💳 Payment Gateway Service"]:::service
        ledgerDb[("💾 Financial Ledger")]:::db
        stripe["🔌 Stripe API"]:::client
    end

    subgraph InventoryLayer["Inventory & Logistics"]
        inventoryService["📦 Inventory Tracker"]:::service
        warehouseDb[("🗄️ Stock DB")]:::db
        shippingService["🚚 Shipping & Fulfillment"]:::service
    end

    subgraph MsgBroker["Asynchronous Communication"]
        kafka["📣 Apache Kafka Event Bus"]:::queue
    end

    subgraph NotificationLayer["Communication"]
        notificationService["✉️ Notification Dispatcher"]:::service
        smtp["📧 Sendgrid / SMTP Server"]:::client
    end

    %% Client Interactions
    web --> cdn
    web --> gateway
    mobile --> gateway

    %% Gateway to Auth
    gateway --> authService
    authService --> sessionDb

    %% Checkout flow
    gateway --> checkoutService
    checkoutService --> authService
    checkoutService --> cartService
    checkoutService --> catalogService
    
    %% Order Database and Payment
    checkoutService --> orderDb
    checkoutService --> paymentService
    paymentService --> stripe
    paymentService --> ledgerDb

    %% Inventory updates
    checkoutService --> inventoryService
    inventoryService --> warehouseDb

    %% Event dispatch
    checkoutService -- "Publish Order-Placed" --> kafka
    inventoryService -- "Publish Low-Stock-Alert" --> kafka

    %% Consumers
    kafka -- "Consume Events" --> notificationService
    kafka -- "Trigger Shipment" --> shippingService
    
    notificationService --> smtp
    shippingService --> warehouseDb
`
  },
  sequence: {
    name: "MFA Authentication Lifecycle",
    icon: "RefreshCw",
    code: `sequenceDiagram
    autonumber
    actor User as 👤 User Client
    participant Web as 🌐 Frontend Application
    participant Gateway as 🛡️ API Gateway
    participant Auth as 🔐 Auth Service
    participant MFA as 📱 MFA Provider (Duo/Okta)
    participant DB as 🗄️ User DB
    participant Cache as 💾 Redis Session Cache

    User->>Web: Click Login (Username & Password)
    Web->>Gateway: POST /auth/login
    Gateway->>Auth: Validate Credentials
    Auth->>DB: Fetch user profile & password hash
    DB-->>Auth: Password hash & settings
    
    alt Invalid Credentials
        Auth-->>Gateway: 401 Unauthorized (Invalid credentials)
        Gateway-->>Web: Error Message
        Web-->>User: Show "Incorrect username or password"
    else Valid Credentials
        Auth->>Auth: Verify PBKDF2 / bcrypt hash
        Auth->>DB: Check MFA settings
        DB-->>Auth: MFA Enabled (TOPT / SMS)
        Auth->>Cache: Create Temporary Pre-Auth Session (Expiry: 5m)
        Cache-->>Auth: Temp Session ID
        Auth-->>Gateway: 200 OK (MFA Challenge Required + Temp Session)
        Gateway-->>Web: Redirect to MFA verification page
        Web-->>User: Request OTP code from authenticator
    end

    User->>Web: Input 6-Digit OTP Code
    Web->>Gateway: POST /auth/mfa/verify (Temp Session + Code)
    Gateway->>Auth: Verify MFA OTP
    Auth->>MFA: Verify Code against Secret Seed
    MFA-->>Auth: Verification Success (True)

    alt Verification Fails
        Auth-->>Gateway: 400 Bad Request (Invalid OTP)
        Gateway-->>Web: Error Message
        Web-->>User: Show "Invalid code. Try again"
    else Verification Succeeds
        Auth->>DB: Update last login timestamp
        Auth->>Cache: Generate JWT Access & Refresh Tokens
        Cache-->>Auth: Session registered
        Auth-->>Gateway: 200 OK (Set-Cookie: JWT Token)
        Gateway-->>Web: Success payload
        Web-->>User: Display Dashboard (Authenticated State)
    end
`
  },
  er: {
    name: "SaaS Billing System ERD",
    icon: "Database",
    code: `erDiagram
    TENANT ||--o{ USER : "hosts"
    TENANT ||--o{ SUBSCRIPTION : "billed_via"
    TENANT ||--o{ INVOICE : "accumulates"
    
    USER ||--o{ AUDIT_LOG : "triggers"
    USER }o--o{ ROLE : "assigned"
    
    SUBSCRIPTION ||--|| PLAN : "defines_limits"
    SUBSCRIPTION ||--o{ SUBSCRIPTION_ITEM : "contains"
    PLAN ||--o{ PLAN_ITEM : "specifies"
    
    INVOICE ||--o{ INVOICE_LINE : "comprises"
    INVOICE_LINE }o--|| SUBSCRIPTION_ITEM : "bills_for"

    TENANT {
        uuid id PK
        string company_name
        string billing_email
        string timezone
        timestamp created_at
    }

    USER {
        uuid id PK
        uuid tenant_id FK
        string full_name
        string email UNIQUE
        string password_hash
        boolean is_active
        timestamp last_login
    }

    SUBSCRIPTION {
        uuid id PK
        uuid tenant_id FK
        uuid plan_id FK
        string status "active | trialing | past_due | canceled"
        timestamp current_period_start
        timestamp current_period_end
        string billing_cycle "monthly | yearly"
    }

    INVOICE {
        uuid id PK
        uuid tenant_id FK
        string invoice_number UNIQUE
        integer subtotal_cents
        integer tax_cents
        integer total_cents
        string currency
        string payment_status "paid | open | uncollectible"
        timestamp due_date
    }

    PLAN {
        uuid id PK
        string name "Starter | Growth | Enterprise"
        integer base_price_cents
        boolean is_active
    }
`
  },
  class: {
    name: "E-Commerce Domain Model",
    icon: "Box",
    code: `classDiagram
    direction LR
    class Customer {
        +String customerId
        +String name
        +String email
        +Address billingAddress
        +Address shippingAddress
        +placeOrder(Cart cart) Order
    }

    class Cart {
        +List~CartItem~ items
        +double getSubtotal()
        +addItem(Product product, int qty)
        +removeItem(Product product)
        +clear()
    }

    class CartItem {
        +Product product
        +int quantity
        +double getTotalPrice()
    }

    class Product {
        +String productId
        +String title
        +double price
        +int stockQuantity
        +boolean isAvailable()
        +updateStock(int diff)
    }

    class Order {
        +String orderId
        +Customer customer
        +List~OrderItem~ items
        +OrderStatus status
        +double totalAmount
        +PaymentDetails payment
        +processPayment() boolean
        +cancel()
    }

    class OrderItem {
        +Product product
        +double priceAtPurchase
        +int quantity
    }

    class PaymentDetails {
        +String transactionId
        +String cardBrand
        +String lastFour
        +PaymentStatus status
    }

    Customer "1" *-- "1" Cart : manages
    Cart "1" *-- "many" CartItem : contains
    CartItem "many" --> "1" Product : references
    Customer "1" --> "many" Order : places
    Order "1" *-- "many" OrderItem : records
    OrderItem "many" --> "1" Product : includes
    Order "1" *-- "1" PaymentDetails : pays_via
`
  },
  state: {
    name: "ATM Session State Machine",
    icon: "Activity",
    code: `stateDiagram-v2
    [*] --> Idle

    state Idle {
        [*] --> WaitingForCard
        WaitingForCard --> CardInserted : Insert Card
    }

    state CardInserted {
        [*] --> ReadCardData
        ReadCardData --> PinEntry : Success
        ReadCardData --> EjectCard : Read Error
    }

    state PinEntry {
        [*] --> PromptPin
        PromptPin --> CheckingPin : Submit PIN
        CheckingPin --> SessionActive : Valid PIN
        CheckingPin --> PromptPin : Invalid PIN (Retries < 3)
        CheckingPin --> LockAccount : Invalid PIN (Retries >= 3)
    }

    state SessionActive {
        [*] --> DisplayMenu
        DisplayMenu --> CashWithdrawal : Select Withdraw
        DisplayMenu --> BalanceInquiry : Select Balance
        DisplayMenu --> TransferFunds : Select Transfer
        
        state CashWithdrawal {
            [*] --> EnterAmount
            EnterAmount --> CheckDispenserStock : Submit Amount
            CheckDispenserStock --> DispensingCash : Stock Available
            CheckDispenserStock --> OutOfFunds : Empty / Jammed
            DispensingCash --> PrintReceipt : Cash Taken
        }

        state BalanceInquiry {
            [*] --> FetchBalance
            FetchBalance --> DisplayBalance
            DisplayBalance --> ReturnMenu : Done
        }

        PrintReceipt --> ReturnMenu
        OutOfFunds --> ReturnMenu
    }

    ReturnMenu --> DisplayMenu : Go Back
    ReturnMenu --> EjectCard : Exit Session

    LockAccount --> [*] : Contact Bank Support
    EjectCard --> Idle : Card Removed
`
  },
  gantt: {
    name: "Product Launch Roadmap",
    icon: "Calendar",
    code: `gantt
    title Premium Application Launch Plan
    dateFormat  YYYY-MM-DD
    axisFormat  %m-%d

    section Alpha Phase
    Design Architecture      :active, des1, 2026-06-01, 7d
    Core Canvas Development  :        canvas1, after des1, 10d
    Editor & UI Core         :        editor1, after des1, 8d
    Alpha Testing Gate       :crit,   alpha_gate, after canvas1, 2d

    section Beta Phase
    Minimap Integration      :        beta1, after alpha_gate, 5d
    Export & Share Features  :        beta2, after alpha_gate, 6d
    Performance Optimization :        perf1, after beta1, 4d
    Public Beta Deployment   :active, beta_deploy, after perf1, 3d

    section Launch Phase
    Security Compliance Audit:crit,   audit1, 2026-06-25, 4d
    Marketing & Press Kit    :        mkt1, after beta_deploy, 5d
    Production Release       :milestone, prod1, 2026-07-02, 0d
`
  },
  git: {
    name: "Git Branching Workflow",
    icon: "GitFork",
    code: `gitGraph
    commit id: "Initial commit"
    commit id: "Set up boilerplate"
    branch develop
    checkout develop
    commit id: "Add editor UI"
    commit id: "Add canvas pan/zoom"
    branch feature/minimap
    checkout feature/minimap
    commit id: "Implement canvas bounding box"
    commit id: "Implement minimap drag-to-pan"
    checkout develop
    merge feature/minimap id: "Merge minimap feature"
    checkout main
    commit id: "Hotfix styling issue" tag: "v1.0.1"
    checkout develop
    merge main id: "Sync hotfix"
    commit id: "Prepare v1.1.0 release"
    checkout main
    merge develop id: "Release v1.1.0" tag: "v1.1.0"
`
  },
  mindmap: {
    name: "Feature Discovery Mindmap",
    icon: "Compass",
    code: `mindmap
  root((Mermaid Workspace))
    Editor Features
      Syntax Highlighting
      Auto-Save
      Templates
      Undo-Redo History
    Visual Capabilities
      Pan & Zoom
      Minimap navigation
      Lock Canvas
      Theme Matching
        Light Theme
        Dark Theme
    Export Suit
      Vector SVG
      High-Res PNG
      Print PDF
      Web Share Link
    Infrastructure
      Vite Bundler
      React Rendering
      Local Storage Sync
`
  }
};
