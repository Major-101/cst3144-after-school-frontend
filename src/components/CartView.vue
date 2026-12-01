<template>
  <section class="cart-section" aria-label="Shopping Cart and Checkout">
    <div class="cart-header">
      <div>
        <h2>Your Shopping Cart</h2>
        <p class="cart-subtitle">Review your selected classes and complete your reservation</p>
      </div>
      <button
        type="button"
        class="btn-continue-shopping"
        aria-label="Continue shopping and return to lesson catalog"
        @click="$emit('back-to-lessons')"
      >
        ← Continue Shopping
      </button>
    </div>

    <!-- Empty Cart State -->
    <div v-if="cart.length === 0" class="empty-cart-card" role="status">
      <span class="empty-cart-icon" aria-hidden="true">🛒</span>
      <h3>Your shopping cart is empty</h3>
      <p>You haven't reserved spaces in any classes yet.</p>
      <button
        type="button"
        class="btn-browse-classes"
        aria-label="Browse lessons catalog"
        @click="$emit('back-to-lessons')"
      >
        Browse Lessons Catalog
      </button>
    </div>

    <!-- Populated Cart Items & Checkout Layout -->
    <div v-else class="cart-content-layout">
      <!-- Left Column: Cart Items List -->
      <div class="cart-items-list" aria-label="Cart items">
        <article
          v-for="item in cart"
          :key="item._id"
          class="cart-item-card"
        >
          <div class="cart-item-image-wrap">
            <img
              :src="getLessonImageUrl(item.image)"
              :alt="`${item.topic} lesson icon`"
              class="cart-item-image"
              @error="handleLessonImageError($event, item.topic)"
            />
          </div>

          <div class="cart-item-details">
            <h3 class="cart-item-topic">{{ item.topic }}</h3>
            <p class="cart-item-meta">
              <span><span aria-hidden="true">📍</span> {{ item.location }}</span>
              <span aria-hidden="true">&bull;</span>
              <span>Unit Price: £{{ item.price }}</span>
            </p>
            <p class="cart-item-qty">
              Reserved Spaces: <strong>{{ item.quantity }}</strong>
            </p>
          </div>

          <div class="cart-item-actions">
            <span class="cart-item-subtotal" :aria-label="`Subtotal ${item.price * item.quantity} pounds`">
              £{{ item.price * item.quantity }}
            </span>
            <button
              type="button"
              class="btn-remove"
              :aria-label="`Remove 1 space of ${item.topic} from cart`"
              @click="$emit('remove-item', item)"
              title="Remove 1 space from cart"
            >
              Remove
            </button>
          </div>
        </article>
      </div>

      <!-- Right Column: Order Summary & Checkout Form -->
      <div class="cart-summary-col">
        <!-- Order Summary Card -->
        <div class="summary-card">
          <h3>Order Summary</h3>

          <div class="summary-row">
            <span>Total Spaces Booked:</span>
            <strong>{{ totalCartCount }}</strong>
          </div>

          <div class="summary-row">
            <span>Total Classes:</span>
            <strong>{{ cart.length }}</strong>
          </div>

          <hr class="summary-divider" />

          <div class="summary-row total-row">
            <span>Total Amount:</span>
            <strong class="total-amount">£{{ totalCartPrice }}</strong>
          </div>
        </div>

        <!-- Checkout Form Card -->
        <section class="checkout-card" aria-label="Customer checkout form">
          <div class="checkout-header">
            <h3>Customer Checkout</h3>
            <span class="checkout-badge">Required</span>
          </div>

          <form @submit.prevent="onSubmit" class="checkout-form" novalidate>
            <!-- Name Field -->
            <div class="form-group">
              <label for="checkout-name" class="form-label">
                Full Name <span class="required" aria-hidden="true">*</span>
              </label>
              <div class="input-wrap">
                <input
                  id="checkout-name"
                  type="text"
                  v-model="checkoutName"
                  placeholder="e.g. John Smith"
                  class="form-input"
                  :class="{
                    'is-valid': checkoutName && isNameValid,
                    'is-invalid': checkoutName && !isNameValid
                  }"
                  :aria-invalid="Boolean(checkoutName && !isNameValid)"
                  :aria-describedby="checkoutName && !isNameValid ? 'checkout-name-error' : 'checkout-name-hint'"
                  autocomplete="name"
                  required
                  :disabled="isSubmitting"
                />
                <span v-if="checkoutName && isNameValid" class="valid-icon" aria-hidden="true">✓</span>
              </div>
              <p
                v-if="checkoutName && !isNameValid"
                id="checkout-name-error"
                class="field-error-msg"
                role="alert"
              >
                Name must contain letters and spaces only.
              </p>
              <p v-else id="checkout-name-hint" class="field-hint">
                Letters and spaces only
              </p>
            </div>

            <!-- Phone Field -->
            <div class="form-group">
              <label for="checkout-phone" class="form-label">
                Phone Number <span class="required" aria-hidden="true">*</span>
              </label>
              <div class="input-wrap">
                <input
                  id="checkout-phone"
                  type="tel"
                  v-model="checkoutPhone"
                  placeholder="e.g. 07123456789"
                  class="form-input"
                  :class="{
                    'is-valid': checkoutPhone && isPhoneValid,
                    'is-invalid': checkoutPhone && !isPhoneValid
                  }"
                  :aria-invalid="Boolean(checkoutPhone && !isPhoneValid)"
                  :aria-describedby="checkoutPhone && !isPhoneValid ? 'checkout-phone-error' : 'checkout-phone-hint'"
                  autocomplete="tel"
                  required
                  :disabled="isSubmitting"
                />
                <span v-if="checkoutPhone && isPhoneValid" class="valid-icon" aria-hidden="true">✓</span>
              </div>
              <p
                v-if="checkoutPhone && !isPhoneValid"
                id="checkout-phone-error"
                class="field-error-msg"
                role="alert"
              >
                Phone must contain numbers only.
              </p>
              <p v-else id="checkout-phone-hint" class="field-hint">
                Digits only (e.g. 07123456789)
              </p>
            </div>

            <!-- Submission Error Message -->
            <div v-if="checkoutError" class="checkout-error-box" role="alert">
              <strong>Booking Failed:</strong> {{ checkoutError }}
            </div>

            <!-- Checkout Submit Button -->
            <button
              type="submit"
              class="btn-checkout"
              :disabled="!isCheckoutValid"
              :aria-busy="isSubmitting"
            >
              <span v-if="isSubmitting" class="checkout-spinner" aria-hidden="true"></span>
              <span>{{ isSubmitting ? 'Processing Booking...' : `Confirm & Book (£${totalCartPrice})` }}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue';
import { getLessonImageUrl } from '../services/apiService';
import { handleLessonImageError } from '../utils/imageFallback';

const props = defineProps({
  cart: {
    type: Array,
    required: true
  },
  totalCartCount: {
    type: Number,
    required: true
  },
  totalCartPrice: {
    type: Number,
    required: true
  },
  isSubmitting: {
    type: Boolean,
    default: false
  },
  checkoutError: {
    type: String,
    default: null
  }
});

const emit = defineEmits(['remove-item', 'submit-order', 'back-to-lessons']);

// Checkout Form State
const checkoutName = ref('');
const checkoutPhone = ref('');

// Name validation: Letters and spaces only, non-empty after trimming
const isNameValid = computed(() => {
  const trimmed = checkoutName.value.trim();
  return trimmed.length > 0 && /^[A-Za-z\s]+$/.test(trimmed);
});

// Phone validation: Numbers only, non-empty after trimming
const isPhoneValid = computed(() => {
  const trimmed = checkoutPhone.value.trim();
  return trimmed.length > 0 && /^\d+$/.test(trimmed);
});

// Checkout button validity: both fields valid, cart has items, not submitting
const isCheckoutValid = computed(() => {
  return isNameValid.value && isPhoneValid.value && props.cart.length > 0 && !props.isSubmitting;
});

const onSubmit = () => {
  if (!isCheckoutValid.value) return;
  emit('submit-order', {
    name: checkoutName.value.trim(),
    phone: checkoutPhone.value.trim()
  });
};

const resetForm = () => {
  checkoutName.value = '';
  checkoutPhone.value = '';
};

defineExpose({ resetForm });
</script>

<style scoped>
/* SHOPPING CART VIEW STYLES */
.cart-section {
  animation: fadeIn 0.2s ease-in-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.cart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 2px solid #e2e8f0;
}

.cart-header h2 {
  margin: 0 0 0.35rem;
  font-size: 1.75rem;
  color: #0f172a;
}

.cart-subtitle {
  margin: 0;
  color: #64748b;
  font-size: 0.95rem;
}

.btn-continue-shopping {
  padding: 0.55rem 1.15rem;
  background-color: #ffffff;
  color: #334155;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.btn-continue-shopping:hover {
  background-color: #f1f5f9;
  border-color: #94a3b8;
}

.btn-continue-shopping:focus-visible,
.btn-browse-classes:focus-visible,
.btn-remove:focus-visible,
.btn-checkout:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}

.empty-cart-card {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 4rem 2rem;
  text-align: center;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
}

.empty-cart-icon {
  font-size: 3.5rem;
  display: block;
  margin-bottom: 1rem;
}

.empty-cart-card h3 {
  margin: 0 0 0.5rem;
  font-size: 1.4rem;
  color: #0f172a;
}

.empty-cart-card p {
  color: #64748b;
  margin: 0 0 1.5rem;
}

.btn-browse-classes {
  padding: 0.7rem 1.5rem;
  background-color: #2563eb;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.btn-browse-classes:hover {
  background-color: #1d4ed8;
}

/* Cart Layout: Two Columns on Desktop */
.cart-content-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 2rem;
  align-items: start;
}

.cart-items-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
}

.cart-item-card {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1.25rem;
  display: flex;
  align-items: center;
  gap: 1.25rem;
  min-width: 0;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.04);
  transition: box-shadow 0.2s ease;
}

.cart-item-card:hover {
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.08);
}

.cart-item-image-wrap {
  width: 80px;
  height: 80px;
  flex-shrink: 0;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem;
  box-sizing: border-box;
}

.cart-item-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.cart-item-details {
  flex: 1;
  min-width: 0;
}

.cart-item-topic {
  margin: 0 0 0.35rem;
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
  word-break: break-word;
}

.cart-item-meta {
  margin: 0 0 0.4rem;
  font-size: 0.88rem;
  color: #64748b;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 0.5rem;
  align-items: center;
}

.cart-item-qty {
  margin: 0;
  font-size: 0.9rem;
  color: #334155;
}

.cart-item-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.75rem;
  flex-shrink: 0;
}

.cart-item-subtotal {
  font-size: 1.25rem;
  font-weight: 700;
  color: #059669;
}

.btn-remove {
  padding: 0.4rem 0.85rem;
  background-color: #fff1f2;
  color: #e11d48;
  border: 1px solid #fecdd3;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.btn-remove:hover {
  background-color: #ffe4e6;
  border-color: #fda4af;
  color: #be123c;
}

/* Cart Summary Column */
.cart-summary-col {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  min-width: 0;
}

.summary-card {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
}

.summary-card h3 {
  margin: 0 0 1.25rem;
  font-size: 1.25rem;
  color: #0f172a;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid #f1f5f9;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.95rem;
  margin-bottom: 0.75rem;
  color: #475569;
}

.summary-row strong {
  color: #0f172a;
}

.summary-divider {
  border: none;
  border-top: 1px solid #e2e8f0;
  margin: 1rem 0;
}

.total-row {
  font-size: 1.15rem;
  margin-bottom: 0;
}

.total-row span {
  font-weight: 700;
  color: #0f172a;
}

.total-amount {
  font-size: 1.5rem;
  color: #059669;
  font-weight: 800;
}

/* Checkout Form Card */
.checkout-card {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
}

.checkout-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid #f1f5f9;
}

.checkout-header h3 {
  margin: 0;
  font-size: 1.2rem;
  color: #0f172a;
}

.checkout-badge {
  background-color: #eff6ff;
  color: #2563eb;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
}

.checkout-form {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.form-label {
  font-size: 0.88rem;
  font-weight: 600;
  color: #334155;
}

.required {
  color: #dc2626;
}

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.form-input {
  width: 100%;
  padding: 0.65rem 0.85rem;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.95rem;
  color: #0f172a;
  background-color: #ffffff;
  transition: all 0.2s ease;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.form-input:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 1px;
}

.form-input.is-valid {
  border-color: #10b981;
  padding-right: 2.2rem;
}

.form-input.is-valid:focus {
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
}

.form-input.is-invalid {
  border-color: #ef4444;
  background-color: #fef2f2;
}

.form-input.is-invalid:focus {
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.15);
}

.valid-icon {
  position: absolute;
  right: 0.75rem;
  color: #10b981;
  font-weight: 800;
  font-size: 1rem;
  pointer-events: none;
}

.field-error-msg {
  margin: 0.2rem 0 0;
  font-size: 0.8rem;
  color: #dc2626;
  font-weight: 500;
}

.field-hint {
  margin: 0.2rem 0 0;
  font-size: 0.78rem;
  color: #94a3b8;
}

.checkout-error-box {
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  padding: 0.75rem 1rem;
  color: #991b1b;
  font-size: 0.85rem;
  line-height: 1.4;
}

.btn-checkout {
  margin-top: 0.5rem;
  width: 100%;
  padding: 0.8rem;
  background-color: #059669;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(5, 150, 105, 0.2);
}

.btn-checkout:hover:not(:disabled) {
  background-color: #047857;
  transform: translateY(-1px);
}

.btn-checkout:disabled {
  background-color: #cbd5e1;
  color: #64748b;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

.checkout-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

/* Responsive adjustments */
@media (max-width: 960px) {
  .cart-content-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 768px) {
  .cart-item-card {
    flex-direction: column;
    align-items: flex-start;
  }

  .cart-item-actions {
    width: 100%;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #f1f5f9;
    padding-top: 0.75rem;
  }
}

@media (max-width: 640px) {
  .cart-header {
    flex-direction: column;
    align-items: stretch;
    gap: 0.75rem;
  }

  .cart-header h2 {
    font-size: 1.45rem;
  }

  .btn-continue-shopping {
    width: 100%;
    text-align: center;
  }

  .cart-item-card {
    padding: 1rem;
    gap: 0.9rem;
  }

  .cart-item-image-wrap {
    width: 64px;
    height: 64px;
  }

  .summary-card,
  .checkout-card {
    padding: 1.15rem;
  }
}
</style>
