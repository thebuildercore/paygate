paygate/                     # Root folder
├── .gitignore               # Global ignore (node_modules, target, etc.)
├── README.md                # Your hackathon pitch and setup instructions
│
├── proxy/                   # 🦀 THE CORE MOAT (Rust)
│   ├── Cargo.toml           
│   ├── .env                 # Proxy config (Dodo keys, Proxy Port)
│   └── src/
│       ├── main.rs          
│       ├── proxy.rs         
│       ├── x402.rs          
│       ├── invoice.rs       
│       ├── verifier.rs      
│       ├── config.rs        
│       └── errors.rs        
│
├── agent/                   # 🤖 THE AI CLIENT (Node.js or Python)
│   ├── package.json         # Dependencies (e.g., @solana/web3.js, openai)
│   ├── .env                 # Agent config (Funded Solana Private Key)
│   └── index.js             # The script that makes requests, parses 402s, and pays
│
└── frontend/                # 💻 THE DEMO UI (Next.js / React)
    ├── package.json         
    ├── .env.local           # Frontend config
    └── src/                 # The visual dashboard for the judges (showing Dodo balance)