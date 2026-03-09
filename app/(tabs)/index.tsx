import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type StoreInfo = { price: number; original: number; onSale: boolean; inStock: boolean };

type Product = {
  id: number;
  name: string;
  category: string;
  image: string;
  stores: Partial<Record<string, StoreInfo>>;
  alertPrice: number;
  alertEnabled: boolean;
  alerted: boolean;
};

type AlertItem = {
  id: number;
  productName: string;
  store: string;
  oldPrice: number;
  newPrice: number;
  time: string;
  read: boolean;
};

const STORES = [
  { id: "woolworths", name: "Woolworths", color: "#00aa46", logo: "🟢" },
  { id: "coles", name: "Coles", color: "#e2231a", logo: "🔴" },
  { id: "aldi", name: "ALDI", color: "#003580", logo: "🔵" },
  { id: "iga", name: "IGA", color: "#e8522c", logo: "🟠" },
  { id: "costco", name: "Costco", color: "#005dab", logo: "🔷" },
];

const INITIAL_TRACKED = [
  {
    id: 1,
    name: "Cadbury Dairy Milk 200g",
    category: "Confectionery",
    image: "🍫",
    stores: {
      woolworths: { price: 4.5, original: 6.0, onSale: true, inStock: true },
      coles: { price: 6.0, original: 6.0, onSale: false, inStock: true },
      aldi: { price: 3.49, original: 3.49, onSale: false, inStock: true },
      iga: { price: 6.5, original: 6.5, onSale: false, inStock: false },
    },
    alertPrice: 4.0,
    alertEnabled: true,
    alerted: true,
  },
  {
    id: 2,
    name: "Sanitarium Weet-Bix 750g",
    category: "Breakfast",
    image: "🌾",
    stores: {
      woolworths: { price: 5.5, original: 5.5, onSale: false, inStock: true },
      coles: { price: 4.9, original: 6.5, onSale: true, inStock: true },
      aldi: { price: 3.99, original: 3.99, onSale: false, inStock: true },
      iga: { price: 6.2, original: 6.2, onSale: false, inStock: true },
    },
    alertPrice: 4.5,
    alertEnabled: true,
    alerted: false,
  },
  {
    id: 3,
    name: "Panadol Regular 20 Tablets",
    category: "Pharmacy",
    image: "💊",
    stores: {
      woolworths: { price: 7.0, original: 7.0, onSale: false, inStock: true },
      coles: { price: 7.0, original: 7.0, onSale: false, inStock: true },
      iga: { price: 8.5, original: 8.5, onSale: false, inStock: true },
    },
    alertPrice: 5.0,
    alertEnabled: false,
    alerted: false,
  },
  {
    id: 4,
    name: "Anchor Butter 500g",
    category: "Dairy",
    image: "🧈",
    stores: {
      woolworths: { price: 6.0, original: 8.0, onSale: true, inStock: true },
      coles: { price: 7.5, original: 7.5, onSale: false, inStock: true },
      aldi: { price: 5.49, original: 5.49, onSale: false, inStock: false },
      iga: { price: 8.0, original: 8.0, onSale: false, inStock: true },
      costco: { price: 4.8, original: 4.8, onSale: false, inStock: true },
    },
    alertPrice: 5.5,
    alertEnabled: true,
    alerted: true,
  },
];

const ALERTS = [
  { id: 1, productName: "Cadbury Dairy Milk 200g", store: "Woolworths", oldPrice: 6.0, newPrice: 4.5, time: "2 hours ago", read: false },
  { id: 2, productName: "Anchor Butter 500g", store: "Woolworths", oldPrice: 8.0, newPrice: 6.0, time: "5 hours ago", read: false },
  { id: 3, productName: "Coca-Cola 24 Pack", store: "Coles", oldPrice: 22.0, newPrice: 16.0, time: "Yesterday", read: true },
];

function PriceTag({ price, original, onSale }: { price: number; original: number; onSale: boolean }) {
  const savings = onSale ? Math.round(((original - price) / original) * 100) : 0;
  return (
    <View style={{ alignItems: "flex-end" }}>
      <Text style={{ color: onSale ? "#e2231a" : "#1a1a2e", fontWeight: "700", fontSize: 16 }}>
        ${price.toFixed(2)}
      </Text>
      {onSale && (
        <Text style={{ color: "#888", fontSize: 11, textDecorationLine: "line-through" }}>
          ${original.toFixed(2)}
        </Text>
      )}
      {onSale && (
        <View style={{
          backgroundColor: "#e2231a", borderRadius: 99,
          paddingHorizontal: 6, paddingVertical: 1, marginTop: 2,
        }}>
          <Text style={{ color: "white", fontSize: 10, fontWeight: "700" }}>
            -{savings}%
          </Text>
        </View>
      )}
    </View>
  );
}

function ProductCard({ product, onToggleAlert, onRemove }: { product: Product; onToggleAlert: (id: number) => void; onRemove: (id: number) => void }) {
  const [expanded, setExpanded] = useState(false);
  const storeEntries = (Object.entries(product.stores) as [string, StoreInfo | undefined][]).filter((e): e is [string, StoreInfo] => e[1] !== undefined);
  const cheapest = storeEntries.reduce((a, b) => a[1].price < b[1].price ? a : b);
  const salesCount = storeEntries.filter(([, s]) => s.onSale).length;

  return (
    <View style={{
      backgroundColor: "white",
      borderRadius: 20,
      padding: 16,
      borderWidth: product.alerted && product.alertEnabled ? 2.5 : 0,
      borderColor: product.alerted && product.alertEnabled ? "#00aa46" : "transparent",
      marginBottom: 16,
    }}>
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14 }}>
        <View style={{
          width: 52, height: 52, borderRadius: 14,
          backgroundColor: "#f5f7fa",
          alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <Text style={{ fontSize: 27 }}>{product.image}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "700", fontSize: 15, color: "#1a1a2e" }}>
            {product.name}
          </Text>
          <Text style={{ fontSize: 12, color: "#999", marginTop: 2 }}>{product.category}</Text>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            {salesCount > 0 && (
              <View style={{
                backgroundColor: "#fff0f0", borderRadius: 99,
                paddingHorizontal: 8, paddingVertical: 2,
              }}>
                <Text style={{ color: "#e2231a", fontSize: 11, fontWeight: "600" }}>
                  🔥 {salesCount} store{salesCount > 1 ? "s" : ""} on sale
                </Text>
              </View>
            )}
            <View style={{
              backgroundColor: "#f0fff6", borderRadius: 99,
              paddingHorizontal: 8, paddingVertical: 2,
            }}>
              <Text style={{ color: "#00aa46", fontSize: 11, fontWeight: "600" }}>
                Best: {STORES.find(s => s.id === cheapest[0])?.name} ${cheapest[1].price.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>
        <View style={{ alignItems: "flex-end", gap: 6 }}>
          <TouchableOpacity
            onPress={() => onToggleAlert(product.id)}
            style={{
              backgroundColor: product.alertEnabled ? "#00aa46" : "#f0f0f0",
              borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4,
              flexDirection: "row", alignItems: "center", gap: 3,
            }}
          >
            <Text style={{ color: product.alertEnabled ? "white" : "#aaa", fontSize: 11, fontWeight: "700" }}>
              🔔 {product.alertEnabled ? "On" : "Off"}
            </Text>
          </TouchableOpacity>
          {product.alertEnabled && (
            <Text style={{ fontSize: 10, color: "#999" }}>
              Alert {"<"} ${product.alertPrice.toFixed(2)}
            </Text>
          )}
        </View>
      </View>

      {/* Alert banner */}
      {product.alerted && product.alertEnabled && (
        <View style={{
          backgroundColor: "#f0fff6",
          borderWidth: 1, borderColor: "#b3f0cc", borderRadius: 10,
          paddingHorizontal: 13, paddingVertical: 8, marginTop: 13,
          flexDirection: "row", alignItems: "center", gap: 6,
        }}>
          <Text style={{ fontSize: 12, color: "#007a32", fontWeight: "600" }}>
            ✅ Price alert triggered! Item is on sale now.
          </Text>
        </View>
      )}

      {/* Expand/collapse */}
      <TouchableOpacity
        onPress={() => setExpanded(!expanded)}
        style={{
          marginTop: 11, paddingTop: 10,
          borderTopWidth: 1, borderTopColor: "#f0f0f0",
          alignItems: "center", justifyContent: "center",
        }}
      >
        <Text style={{ color: "#aaa", fontSize: 12 }}>
          {expanded ? "▲ Hide prices" : "▼ Compare all stores"}
        </Text>
      </TouchableOpacity>

      {expanded && (
        <View style={{ marginTop: 10, gap: 6 }}>
          {storeEntries.map(([storeId, info]) => {
            const store = STORES.find(s => s.id === storeId);
            return (
              <View key={storeId} style={{
                flexDirection: "row", alignItems: "center", justifyContent: "space-between",
                paddingHorizontal: 11, paddingVertical: 8, borderRadius: 10,
                backgroundColor: info.onSale ? "#fff8f8" : "#fafafa",
                borderWidth: 1, borderColor: info.onSale ? "#ffd5d5" : "transparent",
              }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={{
                    width: 10, height: 10, borderRadius: 5,
                    backgroundColor: store?.color,
                  }} />
                  <Text style={{ fontSize: 13, fontWeight: "600", color: "#333" }}>{store?.name}</Text>
                  {!info.inStock && (
                    <Text style={{ fontSize: 10, color: "#ccc", fontWeight: "600" }}>OUT OF STOCK</Text>
                  )}
                </View>
                <PriceTag price={info.price} original={info.original} onSale={info.onSale} />
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function AlertsPanel({ alerts, onClearAll }: { alerts: AlertItem[]; onClearAll: () => void }) {
  return (
    <View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Text style={{ fontWeight: "800", fontSize: 18, color: "#1a1a2e" }}>
          Recent Alerts
        </Text>
        <TouchableOpacity onPress={onClearAll}>
          <Text style={{ color: "#aaa", fontSize: 12, textDecorationLine: "underline" }}>Clear all</Text>
        </TouchableOpacity>
      </View>
      {alerts.length === 0 ? (
        <View style={{ alignItems: "center", padding: 32 }}>
          <Text style={{ color: "#ccc", fontSize: 14 }}>
            No alerts yet. We'll notify you when prices drop! 🔔
          </Text>
        </View>
      ) : (
        alerts.map((alert: AlertItem) => (
          <View key={alert.id} style={{
            backgroundColor: alert.read ? "white" : "#f0fff6",
            borderRadius: 16, paddingHorizontal: 19, paddingVertical: 16, marginBottom: 11,
            borderLeftWidth: 3, borderLeftColor: alert.read ? "#eee" : "#00aa46",
          }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View>
                <Text style={{ fontWeight: "700", fontSize: 14, color: "#1a1a2e" }}>{alert.productName}</Text>
                <Text style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
                  @ {alert.store} · {alert.time}
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Text style={{ color: "#bbb", fontSize: 13, textDecorationLine: "line-through" }}>
                  ${alert.oldPrice.toFixed(2)}
                </Text>
                <Text style={{ fontSize: 16 }}>→</Text>
                <Text style={{ color: "#e2231a", fontWeight: "800", fontSize: 16 }}>
                  ${alert.newPrice.toFixed(2)}
                </Text>
              </View>
            </View>
            <View style={{
              marginTop: 6, backgroundColor: "#e2231a", alignSelf: "flex-start",
              borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2,
            }}>
              <Text style={{ color: "white", fontSize: 10, fontWeight: "700" }}>
                SAVED ${(alert.oldPrice - alert.newPrice).toFixed(2)}
              </Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

function AddProductModal({ onClose, onAdd }: { onClose: () => void; onAdd: (p: { name: string; category: string; alertPrice: number; image: string }) => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Groceries");
  const [alertPrice, setAlertPrice] = useState("");

  const emojis: Record<string, string> = { Groceries: "🛒", Dairy: "🥛", Confectionery: "🍫", Breakfast: "🌾", Snacks: "🥨", Beverages: "🧃", Pharmacy: "💊", Frozen: "🧊" };

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" }}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity activeOpacity={1} onPress={() => {}}>
          <View style={{
            backgroundColor: "white", borderTopLeftRadius: 24, borderTopRightRadius: 24,
            paddingHorizontal: 24, paddingTop: 32, paddingBottom: 40,
          }}>
            <View style={{ width: 36, height: 4, backgroundColor: "#e0e0e0", borderRadius: 99, alignSelf: "center", marginBottom: 24 }} />
            <Text style={{ fontWeight: "800", fontSize: 19, marginBottom: 19, color: "#1a1a2e" }}>
              Track New Product
            </Text>
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#888", marginBottom: 4 }}>PRODUCT NAME</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Vegemite 380g"
                style={{
                  paddingHorizontal: 16, paddingVertical: 11, borderRadius: 12,
                  borderWidth: 2, borderColor: "#eee", fontSize: 14,
                }}
              />
            </View>
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#888", marginBottom: 8 }}>CATEGORY</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {Object.keys(emojis).map(c => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCategory(c)}
                    style={{
                      paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12,
                      backgroundColor: category === c ? "#00aa46" : "#f0f0f0",
                    }}
                  >
                    <Text style={{ color: category === c ? "white" : "#333", fontSize: 13, fontWeight: "600" }}>
                      {emojis[c]} {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            <View style={{ marginBottom: 24 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: "#888", marginBottom: 4 }}>ALERT ME WHEN PRICE DROPS BELOW</Text>
              <View>
                <TextInput
                  keyboardType="numeric"
                  value={alertPrice}
                  onChangeText={setAlertPrice}
                  placeholder="0.00"
                  style={{
                    paddingHorizontal: 16, paddingVertical: 11, paddingLeft: 26, borderRadius: 12,
                    borderWidth: 2, borderColor: "#eee", fontSize: 14,
                  }}
                />
                <View style={{ position: "absolute", left: 12, top: 0, bottom: 0, justifyContent: "center" }}>
                  <Text style={{ color: "#aaa", fontSize: 14 }}>$</Text>
                </View>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (!name.trim()) return;
                onAdd({ name, category, alertPrice: parseFloat(alertPrice) || 0, image: emojis[category] });
                onClose();
              }}
              style={{
                paddingVertical: 14, borderRadius: 14,
                backgroundColor: "#00aa46",
                alignItems: "center",
              }}
            >
              <Text style={{ color: "white", fontSize: 16, fontWeight: "800" }}>
                Start Tracking 🔔
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

export default function App() {
  const [tab, setTab] = useState("tracked");
  const [products, setProducts] = useState<Product[]>(INITIAL_TRACKED);
  const [alerts, setAlerts] = useState<AlertItem[]>(ALERTS);
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");

  const unreadAlerts = alerts.filter(a => !a.read).length;
  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleToggleAlert = (id: number) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, alertEnabled: !p.alertEnabled } : p));
  };

  const handleRemove = (id: number) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  const handleAdd = ({ name, category, alertPrice, image }: { name: string; category: string; alertPrice: number; image: string }) => {
    const newProduct = {
      id: Date.now(), name, category, image,
      stores: {
        woolworths: { price: 5.99, original: 5.99, onSale: false, inStock: true },
        coles: { price: 6.49, original: 6.49, onSale: false, inStock: true },
      },
      alertPrice, alertEnabled: true, alerted: false
    };
    setProducts(prev => [newProduct, ...prev]);
  };

  const totalSaved = alerts.reduce((sum, a) => sum + (a.oldPrice - a.newPrice), 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f0fff6" }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header */}
        <View style={{
          backgroundColor: "#00aa46",
          paddingHorizontal: 24, paddingTop: 40, paddingBottom: 24,
          borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
        }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View>
              <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: 12, fontWeight: "600", letterSpacing: 1 }}>G'DAY!</Text>
              <Text style={{ fontWeight: "900", fontSize: 27, color: "white", marginTop: 2 }}>
                Price Chaser 🛒
              </Text>
              <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 13, marginTop: 2 }}>
                Tracking {products.length} items across Aussie supermarkets
              </Text>
            </View>
            <View style={{
              backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 16,
              paddingHorizontal: 16, paddingVertical: 10, alignItems: "center",
            }}>
              <Text style={{ color: "white", fontSize: 10, fontWeight: "700", letterSpacing: 0.5 }}>SAVED</Text>
              <Text style={{ color: "white", fontWeight: "900", fontSize: 21 }}>
                ${totalSaved.toFixed(2)}
              </Text>
            </View>
          </View>

          {/* Search */}
          <View style={{ marginTop: 19 }}>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search your tracked items..."
              style={{
                paddingVertical: 11, paddingRight: 16, paddingLeft: 44,
                borderRadius: 14,
                backgroundColor: "rgba(255,255,255,0.92)",
                fontSize: 14,
              }}
            />
            <View style={{ position: "absolute", left: 14, top: 0, bottom: 0, justifyContent: "center" }}>
              <Text style={{ fontSize: 16 }}>🔍</Text>
            </View>
          </View>
        </View>

        {/* Store badges */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ paddingTop: 16, paddingHorizontal: 24 }} contentContainerStyle={{ gap: 8 }}>
          {STORES.map(store => (
            <View key={store.id} style={{
              backgroundColor: "white", borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4,
              borderWidth: 2, borderColor: store.color + "20",
            }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: store.color }}>
                {store.name}
              </Text>
            </View>
          ))}
        </ScrollView>

        {/* Content */}
        <View style={{ padding: 16, paddingHorizontal: 24 }}>
          {tab === "tracked" && (
            <>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <Text style={{ fontWeight: "800", fontSize: 18, color: "#1a1a2e" }}>
                  Tracked Items
                </Text>
                <Text style={{ color: "#aaa", fontSize: 13 }}>{filteredProducts.length} items</Text>
              </View>
              {filteredProducts.map(p => (
                <ProductCard key={p.id} product={p} onToggleAlert={handleToggleAlert} onRemove={handleRemove} />
              ))}
              {filteredProducts.length === 0 && (
                <View style={{ alignItems: "center", paddingVertical: 48, paddingHorizontal: 16 }}>
                  <Text style={{ fontSize: 40 }}>🔍</Text>
                  <Text style={{ marginTop: 8, color: "#ccc" }}>No items found</Text>
                </View>
              )}
            </>
          )}
          {tab === "alerts" && (
            <AlertsPanel alerts={alerts} onClearAll={() => setAlerts(prev => prev.map(a => ({ ...a, read: true })))} />
          )}
          {tab === "stores" && (
            <View>
              <Text style={{ fontWeight: "800", fontSize: 18, color: "#1a1a2e", marginBottom: 16 }}>
                Supported Stores
              </Text>
              {STORES.map(store => (
                <View key={store.id} style={{
                  backgroundColor: "white", borderRadius: 16, paddingHorizontal: 19, paddingVertical: 16,
                  marginBottom: 11, flexDirection: "row", alignItems: "center", gap: 14,
                }}>
                  <View style={{
                    width: 44, height: 44, borderRadius: 12,
                    backgroundColor: store.color + "15",
                    alignItems: "center", justifyContent: "center",
                  }}>
                    <Text style={{ fontSize: 24 }}>{store.logo}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "700", color: "#1a1a2e" }}>{store.name}</Text>
                    <Text style={{ fontSize: 12, color: "#aaa" }}>
                      {products.filter(p => p.stores[store.id as string]).length} items tracked
                    </Text>
                  </View>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: "#00aa46" }} />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* FAB */}
      {tab === "tracked" && (
        <TouchableOpacity
          onPress={() => setShowAdd(true)}
          style={{
            position: "absolute", bottom: 90, right: 24,
            width: 56, height: 56, borderRadius: 28,
            backgroundColor: "#00aa46",
            alignItems: "center", justifyContent: "center",
          }}
        >
          <Text style={{ color: "white", fontSize: 26, fontWeight: "300" }}>+</Text>
        </TouchableOpacity>
      )}

      {/* Bottom Nav */}
      <View style={{
        backgroundColor: "white", borderTopWidth: 1, borderTopColor: "#f0f0f0",
        flexDirection: "row", paddingTop: 10, paddingBottom: 13,
      }}>
        {[
          { id: "tracked", icon: "🏷️", label: "Tracked" },
          { id: "alerts", icon: "🔔", label: "Alerts", badge: unreadAlerts },
          { id: "stores", icon: "🏪", label: "Stores" },
        ].map(item => (
          <TouchableOpacity
            key={item.id}
            onPress={() => setTab(item.id)}
            style={{
              flex: 1, alignItems: "center", gap: 2,
              paddingVertical: 3, position: "relative",
            }}
          >
            <Text style={{ fontSize: 21 }}>{item.icon}</Text>
            <Text style={{
              fontSize: 11,
              fontWeight: tab === item.id ? "800" : "500",
              color: tab === item.id ? "#00aa46" : "#bbb",
            }}>
              {item.label}
            </Text>
            {(item.badge ?? 0) > 0 && (
              <View style={{
                position: "absolute", top: 0, right: "28%",
                width: 16, height: 16, borderRadius: 8,
                backgroundColor: "#e2231a",
                alignItems: "center", justifyContent: "center",
              }}>
                <Text style={{ color: "white", fontSize: 10, fontWeight: "700" }}>
                  {item.badge}
                </Text>
              </View>
            )}
            {tab === item.id && (
              <View style={{
                position: "absolute", bottom: -6, width: 20, height: 3,
                backgroundColor: "#00aa46", borderRadius: 99,
              }} />
            )}
          </TouchableOpacity>
        ))}
      </View>

      {showAdd && <AddProductModal onClose={() => setShowAdd(false)} onAdd={handleAdd} />}
    </SafeAreaView>
  );
}