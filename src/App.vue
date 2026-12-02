<template>
  <div class="app-layout">
    <!-- Top Navigation Header -->
    <header class="navbar">
      <div class="nav-container">
        <button
          type="button"
          class="brand"
          aria-label="After-School Classes and Activities, go to lesson catalog"
          @click="showCart = false"
        >
          <span class="brand-icon" aria-hidden="true">🎓</span>
          <span class="brand-title">After-School Classes &amp; Activities</span>
        </button>

        <div class="nav-actions">
          <!-- Toggleable Cart / Back Button -->
          <button
            type="button"
            class="cart-btn"
            :class="{ 'in-cart-view': showCart }"
            :disabled="cart.length === 0 && !showCart"
            :aria-pressed="showCart"
            :aria-label="showCart ? 'Back to lessons catalog' : `Open shopping cart, ${totalCartCount} items`"
            @click="showCart = !showCart"
            :title="showCart ? 'Return to Lesson Catalog' : 'View Shopping Cart'"
          >
            <template v-if="showCart">
              <span class="cart-icon" aria-hidden="true">←</span>
              <span class="cart-text">Back to Lessons</span>
            </template>
            <template v-else>
              <span class="cart-icon" aria-hidden="true">🛒</span>
              <span class="cart-text">Cart</span>
              <span class="cart-badge">{{ totalCartCount }}</span>
            </template>
          </button>
        </div>
      </div>
    </header>

    <!-- Main Content Container -->
    <main class="main-content">
      <!-- Order Confirmation Banner (shown upon successful checkout) -->
      <section
        v-if="orderConfirmation"
        class="confirmation-banner"
        role="status"
        aria-live="polite"
      >
        <div class="confirmation-card">
          <div class="confirmation-icon" aria-hidden="true">🎉</div>
          <div class="confirmation-content">
            <h2>Order Placed Successfully!</h2>
            <p class="confirmation-order-id">
              Order Reference: <strong>#{{ orderConfirmation.orderId }}</strong>
            </p>
            <p class="confirmation-thankyou">
              Thank you, <strong>{{ orderConfirmation.name }}</strong>! Your booking for
              <strong>{{ orderConfirmation.totalItems }} space(s)</strong> totaling
              <strong>£{{ orderConfirmation.totalPrice }}</strong> has been confirmed.
            </p>
            <p class="confirmation-contact">
              A booking confirmation has been logged for contact number <strong>{{ orderConfirmation.phone }}</strong>.
            </p>
            <div class="confirmation-items">
              <span v-for="item in orderConfirmation.items" :key="item._id" class="confirmation-chip">
                {{ item.topic }} (×{{ item.quantity }})
              </span>
            </div>
          </div>
          <button
            type="button"
            class="btn-dismiss-confirmation"
            aria-label="Dismiss order confirmation"
            @click="orderConfirmation = null"
            title="Dismiss confirmation"
          >
            ✕ Dismiss
          </button>
        </div>
      </section>

      <!-- Initial Loading Skeleton & Spinner State -->
      <section
        v-if="loading && lessons.length === 0"
        class="catalog-section"
        aria-busy="true"
        aria-label="Loading lessons"
      >
        <div class="loading-status-bar" role="status" aria-live="polite">
          <div class="spinner spinner-sm" aria-hidden="true"></div>
          <span>Loading available classes... (If the server is waking up, this may take a few seconds)</span>
        </div>

        <div class="lessons-grid" aria-hidden="true">
          <div v-for="n in 6" :key="n" class="skeleton-card">
            <div class="skeleton-image shimmer"></div>
            <div class="skeleton-body">
              <div class="skeleton-line title shimmer"></div>
              <div class="skeleton-line shimmer"></div>
              <div class="skeleton-line shimmer"></div>
              <div class="skeleton-line short shimmer"></div>
              <div class="skeleton-btn shimmer"></div>
            </div>
          </div>
        </div>
      </section>

      <!-- Initial Error / Server Waking Up Retry State -->
      <section v-else-if="error && lessons.length === 0" class="state-container error-state">
        <div class="error-card" role="alert">
          <span class="error-icon" aria-hidden="true">⚠️</span>
          <h2>Backend Temporarily Unavailable</h2>
          <p class="error-message">{{ error }}</p>
          <p class="error-hint">
            The backend server may still be waking up or unreachable. Please check your connection and try again.
          </p>
          <button
            type="button"
            class="btn-retry"
            aria-label="Retry loading lessons"
            @click="loadLessons"
          >
            Retry Connection
          </button>
        </div>
      </section>

      <!-- VIEW 1: LESSON CATALOG VIEW (when showCart is false) -->
      <section v-else-if="!showCart" class="catalog-section" :aria-busy="isSearching">
        <!-- Friendly Retry Banner if Search / Refresh Fails while Catalog is Visible -->
        <div v-if="error" class="api-error-banner" role="alert">
          <div class="api-error-text">
            <span aria-hidden="true">⚠️</span>
            <span><strong>Connection issue:</strong> {{ error }}. The server may be waking up.</span>
          </div>
          <button
            type="button"
            class="btn-banner-retry"
            aria-label="Retry fetching lessons"
            @click="retryLastFetch"
          >
            Retry
          </button>
        </div>

        <!-- Search & Teacher Filter Row -->
        <div class="search-filter-row">
          <!-- Live Search Bar -->
          <div class="search-box-wrap" role="search">
            <span class="search-icon" aria-hidden="true">🔍</span>
            <input
              type="search"
              v-model="searchQuery"
              class="search-input"
              placeholder="Search classes by subject, teacher, location, price, or spaces..."
              aria-label="Search classes by subject, teacher, location, price, or spaces"
            />
            <span
              v-if="isSearching"
              class="search-spinner"
              role="status"
              aria-label="Searching lessons"
              title="Searching..."
            ></span>
            <button
              v-if="searchQuery"
              type="button"
              class="btn-clear"
              aria-label="Clear search query"
              @click="clearSearch"
              title="Clear search"
            >
              ✕
            </button>
          </div>

          <!-- Teacher Selector / Filter -->
          <div class="teacher-filter-wrap">
            <label for="teacher-filter" class="teacher-filter-label">
              <span aria-hidden="true">👩‍🏫</span> Teacher:
            </label>
            <select
              id="teacher-filter"
              v-model="selectedTeacher"
              class="teacher-select"
              aria-label="Filter lessons by teacher"
            >
              <option value="">All Teachers</option>
              <option
                v-for="teacher in teacherOptions"
                :key="teacher.fullName"
                :value="teacher.fullName"
              >
                {{ teacher.firstName }} {{ teacher.lastName }}
                <template v-if="teacher.lessonCount"> ({{ teacher.lessonCount }})</template>
              </option>
            </select>
            <button
              v-if="selectedTeacher"
              type="button"
              class="btn-clear-teacher"
              aria-label="Clear teacher filter"
              @click="selectedTeacher = ''"
              title="Show all teachers"
            >
              ✕
            </button>
          </div>
        </div>

        <!-- Sorting Controls Toolbar -->
        <div class="sort-toolbar" role="region" aria-label="Lesson sorting controls">
          <fieldset class="sort-group">
            <legend class="sort-heading">Sort by:</legend>
            <div class="sort-options">
              <label class="sort-radio-label">
                <input type="radio" name="sort-by" value="topic" v-model="sortBy" />
                <span>Subject</span>
              </label>
              <label class="sort-radio-label">
                <input type="radio" name="sort-by" value="location" v-model="sortBy" />
                <span>Location</span>
              </label>
              <label class="sort-radio-label">
                <input type="radio" name="sort-by" value="price" v-model="sortBy" />
                <span>Price</span>
              </label>
              <label class="sort-radio-label">
                <input type="radio" name="sort-by" value="space" v-model="sortBy" />
                <span>Spaces</span>
              </label>
            </div>
          </fieldset>

          <fieldset class="sort-group">
            <legend class="sort-heading">Order:</legend>
            <div class="sort-options">
              <label class="sort-radio-label">
                <input type="radio" name="sort-order" value="asc" v-model="sortOrder" />
                <span>Ascending (A-Z / Low-High)</span>
              </label>
              <label class="sort-radio-label">
                <input type="radio" name="sort-order" value="desc" v-model="sortOrder" />
                <span>Descending (Z-A / High-Low)</span>
              </label>
            </div>
          </fieldset>
        </div>

        <!-- Catalog Header Info -->
        <div class="catalog-header">
          <h2>Available Lessons</h2>
          <span class="catalog-count" aria-live="polite">
            <template v-if="isSearching">Searching classes...</template>
            <template v-else>
              {{ sortedLessons.length }} {{ sortedLessons.length === 1 ? 'class' : 'classes' }}
              <template v-if="searchQuery.trim()"> found for "{{ searchQuery.trim() }}"</template>
              <template v-if="selectedTeacher"> taught by {{ selectedTeacher }}</template>
              <template v-if="!searchQuery.trim() && !selectedTeacher"> listed</template>
            </template>
          </span>
        </div>

        <!-- Search Loading Skeleton Overlay -->
        <div v-if="isSearching && sortedLessons.length === 0" class="lessons-grid" aria-hidden="true">
          <div v-for="n in 3" :key="n" class="skeleton-card">
            <div class="skeleton-image shimmer"></div>
            <div class="skeleton-body">
              <div class="skeleton-line title shimmer"></div>
              <div class="skeleton-line shimmer"></div>
              <div class="skeleton-line short shimmer"></div>
              <div class="skeleton-btn shimmer"></div>
            </div>
          </div>
        </div>

        <!-- Empty Search / Filter Results State -->
        <div v-else-if="sortedLessons.length === 0" class="no-results-card" role="status">
          <span class="no-results-icon" aria-hidden="true">🔎</span>
          <h3>No matching classes found</h3>
          <p v-if="hasActiveFilters">
            We couldn't find any lessons matching your current search or teacher filter.
          </p>
          <p v-else>
            No classes are currently available in the database.
          </p>
          <button
            v-if="hasActiveFilters"
            type="button"
            class="btn-clear-search"
            aria-label="Clear all search and teacher filters"
            @click="clearAllFilters"
          >
            Clear Filters
          </button>
        </div>

        <!-- Responsive Lesson Card Grid -->
        <div v-else class="lessons-grid" :class="{ 'is-refreshing': isSearching }">
          <LessonCard
            v-for="lesson in sortedLessons"
            :key="lesson._id"
            :lesson="lesson"
            :enrolment="enrolmentByLessonId[lesson._id] ?? null"
            @add-to-cart="addToCart"
          />
        </div>
      </section>

      <!-- VIEW 2: SHOPPING CART & CHECKOUT VIEW (when showCart is true) -->
      <CartView
        v-else
        ref="cartViewRef"
        :cart="cart"
        :total-cart-count="totalCartCount"
        :total-cart-price="totalCartPrice"
        :is-submitting="isSubmitting"
        :checkout-error="checkoutError"
        @remove-item="removeFromCart"
        @submit-order="handleCheckout"
        @back-to-lessons="showCart = false"
      />
    </main>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import LessonCard from './components/LessonCard.vue';
import CartView from './components/CartView.vue';
import {
  fetchLessons,
  searchLessons,
  fetchTeachers,
  fetchLessonEnrolment,
  createOrder,
  updateLessonSpaces
} from './services/apiService';

// Reactive State
const lessons = ref([]);
const teachers = ref([]);
const enrolmentByLessonId = ref({});
const cart = ref([]);
const loading = ref(true);
const error = ref(null);
const showCart = ref(false); // Toggle between Lesson Catalog (false) and Cart View (true)
const cartViewRef = ref(null);

// Search & Teacher Filter State
const searchQuery = ref('');
const selectedTeacher = ref('');
const isSearching = ref(false);
let searchDebounceTimer = null;

// Sorting Controls State
const sortBy = ref('topic');       // 'topic' | 'location' | 'price' | 'space'
const sortOrder = ref('asc');      // 'asc' | 'desc'

// Checkout Submission State
const isSubmitting = ref(false);
const checkoutError = ref(null);
const orderConfirmation = ref(null);

// Total items/spaces in cart
const totalCartCount = computed(() => {
  return cart.value.reduce((total, item) => total + item.quantity, 0);
});

// Total cart monetary price
const totalCartPrice = computed(() => {
  return cart.value.reduce((total, item) => total + (item.price * item.quantity), 0);
});

const hasActiveFilters = computed(() => {
  return Boolean(searchQuery.value.trim() || selectedTeacher.value);
});

// Derive distinct teachers from a lesson array (used as fallback if GET /teachers is unavailable)
const deriveTeachersFromLessons = (lessonList) => {
  const map = new Map();
  for (const lesson of lessonList) {
    const firstName = lesson.teacher?.firstName ?? lesson.firstName;
    const lastName = lesson.teacher?.lastName ?? lesson.lastName;
    if (!firstName || !lastName) continue;

    const fullName = `${String(firstName).trim()} ${String(lastName).trim()}`;
    const existing = map.get(fullName.toLowerCase());
    if (existing) {
      existing.lessonCount += 1;
    } else {
      map.set(fullName.toLowerCase(), {
        firstName: String(firstName).trim(),
        lastName: String(lastName).trim(),
        fullName,
        lessonCount: 1
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.lastName.localeCompare(b.lastName));
};

// Options displayed in the teacher dropdown (prefers backend /teachers, falls back to loaded lessons)
const teacherOptions = computed(() => {
  if (teachers.value.length > 0) return teachers.value;
  return deriveTeachersFromLessons(lessons.value);
});

// Helper: Synchronize spaces on fetched lessons with local cart items
const syncLessonsWithCart = (fetchedList) => {
  return fetchedList.map(lesson => {
    const cartItem = cart.value.find(item => item._id === lesson._id);
    const reserved = cartItem ? cartItem.quantity : 0;
    return {
      ...lesson,
      // Ensure space never drops below zero and accurately reflects cart deductions
      space: Math.max(0, lesson.space - reserved)
    };
  });
};

// Computed Sorted Lessons: sorts string and numeric fields without mutating the original array
const sortedLessons = computed(() => {
  return [...lessons.value].sort((a, b) => {
    let comparison = 0;

    if (sortBy.value === 'price' || sortBy.value === 'space') {
      // Numeric comparisons
      const valA = Number(a[sortBy.value]) || 0;
      const valB = Number(b[sortBy.value]) || 0;
      comparison = valA - valB;
    } else {
      // String comparisons with localeCompare
      const strA = String(a[sortBy.value] || '');
      const strB = String(b[sortBy.value] || '');
      comparison = strA.localeCompare(strB, undefined, { sensitivity: 'base' });
    }

    return sortOrder.value === 'desc' ? -comparison : comparison;
  });
});

// Fetch enrolment counts for visible lessons asynchronously without blocking catalog rendering
const loadEnrolmentsForLessons = async (lessonList) => {
  const results = await Promise.allSettled(
    lessonList.map(lesson => fetchLessonEnrolment(lesson._id))
  );

  const updatedMap = { ...enrolmentByLessonId.value };
  results.forEach((result) => {
    if (result.status === 'fulfilled' && result.value?.lessonId) {
      updatedMap[result.value.lessonId] = result.value.enrolment;
    }
  });
  enrolmentByLessonId.value = updatedMap;
};

// Load distinct teachers from backend GET /teachers (gracefully falls back to lesson list)
const loadTeachers = async () => {
  try {
    const data = await fetchTeachers();
    if (Array.isArray(data) && data.length > 0) {
      teachers.value = data;
    }
  } catch (err) {
    console.warn('[Frontend] GET /teachers unavailable, falling back to lesson teacher fields:', err.message);
  }
};

// Fetch all lessons from backend API on mount
const loadLessons = async () => {
  loading.value = true;
  error.value = null;

  try {
    const data = await fetchLessons(selectedTeacher.value);
    const synced = syncLessonsWithCart(Array.isArray(data) ? data : []);
    lessons.value = synced;
    loadEnrolmentsForLessons(synced);
  } catch (err) {
    console.error('[Frontend] Error loading lessons:', err);
    error.value = err.message || 'Failed to connect to backend server.';
  } finally {
    loading.value = false;
  }
};

// Perform live search and/or teacher filter query to backend
const performSearch = async (query) => {
  const trimmed = String(query || '').trim();
  isSearching.value = true;
  error.value = null;

  try {
    let data;
    if (!trimmed) {
      data = await fetchLessons(selectedTeacher.value);
    } else {
      data = await searchLessons(trimmed, selectedTeacher.value);
    }
    const synced = syncLessonsWithCart(Array.isArray(data) ? data : []);
    lessons.value = synced;
    loadEnrolmentsForLessons(synced);
  } catch (err) {
    console.error('[Frontend] Live search failed:', err);
    error.value = err.message || 'Search request failed.';
  } finally {
    isSearching.value = false;
  }
};

// Retry whichever fetch was last active
const retryLastFetch = () => {
  if (hasActiveFilters.value) {
    performSearch(searchQuery.value);
  } else {
    loadLessons();
  }
};

// Debounce search input (~250ms) to avoid flooding backend requests while typing
watch(searchQuery, (newQuery) => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    performSearch(newQuery);
  }, 250);
});

// Trigger immediate backend filter when teacher selection changes
watch(selectedTeacher, () => {
  clearTimeout(searchDebounceTimer);
  performSearch(searchQuery.value);
});

// Clear search input and refresh
const clearSearch = () => {
  searchQuery.value = '';
  clearTimeout(searchDebounceTimer);
  performSearch('');
};

// Clear both search input and selected teacher
const clearAllFilters = () => {
  searchQuery.value = '';
  selectedTeacher.value = '';
  clearTimeout(searchDebounceTimer);
  performSearch('');
};

// Add lesson to reactive cart and decrement space in local state
const addToCart = (lesson) => {
  if (lesson.space <= 0) return;

  // 1. Decrement displayed space locally
  lesson.space -= 1;

  // 2. Track quantity per lesson in reactive cart array
  const existingItem = cart.value.find(item => item._id === lesson._id);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.value.push({
      _id: lesson._id,
      topic: lesson.topic,
      location: lesson.location,
      price: lesson.price,
      image: lesson.image,
      quantity: 1
    });
  }

  console.log(`[Cart] Added "${lesson.topic}". Total cart items: ${totalCartCount.value}`);
};

// Remove 1 space of a lesson from reactive cart and restore 1 space in lessons catalog
const removeFromCart = (cartItem) => {
  const itemIndex = cart.value.findIndex(item => item._id === cartItem._id);
  if (itemIndex === -1) return;

  // 1. Decrement cart quantity or remove item if quantity drops to zero
  if (cart.value[itemIndex].quantity > 1) {
    cart.value[itemIndex].quantity -= 1;
  } else {
    cart.value.splice(itemIndex, 1);
  }

  // 2. Restore 1 available space in the lessons catalog state
  const lesson = lessons.value.find(l => l._id === cartItem._id);
  if (lesson) {
    lesson.space += 1;
  }

  console.log(`[Cart] Removed 1 space of "${cartItem.topic}". Total cart items: ${totalCartCount.value}`);
};

// Handle Checkout Submission & Backend Persistence
const handleCheckout = async ({ name, phone }) => {
  if (cart.value.length === 0 || isSubmitting.value) return;

  isSubmitting.value = true;
  checkoutError.value = null;

  try {
    // 1. Build order payload conforming to backend POST /orders
    const orderPayload = {
      name,
      phone,
      lessonIds: cart.value.map(item => item._id),
      spaces: totalCartCount.value,
      lessons: cart.value.map(item => ({
        lessonId: item._id,
        topic: item.topic,
        quantity: item.quantity,
        price: item.price
      })),
      totalPrice: totalCartPrice.value
    };

    console.log('[Checkout] Submitting order payload:', orderPayload);

    // 2. Submit order to backend POST /orders via native fetch
    const orderResult = await createOrder(orderPayload);
    console.log('[Checkout] Order created successfully:', orderResult);

    // 3. For each booked lesson, persist the new remaining space on the backend (PUT /lessons/:id)
    const bookedItems = [...cart.value];
    const updatePromises = bookedItems.map(item => {
      const currentLesson = lessons.value.find(l => l._id === item._id);
      const remainingSpace = currentLesson ? currentLesson.space : 0;
      console.log(`[Checkout] Updating lesson ${item._id} (${item.topic}) spaces to ${remainingSpace}`);
      return updateLessonSpaces(item._id, remainingSpace);
    });

    await Promise.all(updatePromises);
    console.log('[Checkout] All booked lesson spaces successfully updated in database.');

    // 4. Capture confirmation details for display
    orderConfirmation.value = {
      orderId: orderResult.orderId || orderResult.order?._id || 'CONF-' + Math.floor(100000 + Math.random() * 900000),
      name,
      phone,
      totalItems: totalCartCount.value,
      totalPrice: totalCartPrice.value,
      items: bookedItems
    };

    // 5. Reset cart and checkout input fields
    cart.value = [];
    cartViewRef.value?.resetForm();

    // 6. Refresh enrolment counts for booked lessons
    loadEnrolmentsForLessons(lessons.value);

    // 7. Return smoothly to the Lesson Catalog view
    showCart.value = false;

    // Scroll to top to reveal confirmation banner
    window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch (err) {
    console.error('[Checkout] Error during order submission or space updates:', err);
    checkoutError.value = err.message || 'An error occurred while processing your booking. Please try again.';
  } finally {
    isSubmitting.value = false;
  }
};

onMounted(() => {
  loadTeachers();
  loadLessons();
});
</script>

<style scoped>
/* App Layout */
.app-layout {
  min-height: 100vh;
  background-color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  color: #1e293b;
  overflow-x: hidden;
  box-sizing: border-box;
}

/* Global focus-visible styling inside component tree */
button:focus-visible,
input:focus-visible,
select:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}

/* Top Navbar */
.navbar {
  background-color: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  position: sticky;
  top: 0;
  z-index: 50;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
}

.nav-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0.85rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  box-sizing: border-box;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: none;
  border: none;
  padding: 0.25rem 0.4rem;
  margin: -0.25rem -0.4rem;
  border-radius: 8px;
  cursor: pointer;
  user-select: none;
  text-align: left;
  min-width: 0;
}

.brand-icon {
  font-size: 1.6rem;
  flex-shrink: 0;
}

.brand-title {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.25;
}

.nav-actions {
  flex-shrink: 0;
}

.cart-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.55rem 1.15rem;
  background-color: #2563eb;
  color: #ffffff;
  border: none;
  border-radius: 9999px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 1px 2px 0 rgba(37, 99, 235, 0.2);
}

.cart-btn:hover:not(:disabled) {
  background-color: #1d4ed8;
  transform: translateY(-1px);
}

.cart-btn.in-cart-view {
  background-color: #475569;
}

.cart-btn.in-cart-view:hover {
  background-color: #334155;
}

.cart-btn:disabled {
  background-color: #94a3b8;
  cursor: not-allowed;
  opacity: 0.7;
  transform: none;
  box-shadow: none;
}

.cart-icon {
  font-size: 1.1rem;
}

.cart-badge {
  background-color: #ffffff;
  color: #2563eb;
  border-radius: 9999px;
  padding: 0.15rem 0.55rem;
  font-size: 0.8rem;
  font-weight: 700;
  min-width: 1.25rem;
  text-align: center;
}

.cart-btn:disabled .cart-badge {
  color: #64748b;
  background-color: #f1f5f9;
}

/* Main Content */
.main-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
  box-sizing: border-box;
}

/* Order Confirmation Banner */
.confirmation-banner {
  margin-bottom: 2rem;
  animation: slideDown 0.3s ease-out;
}

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.confirmation-card {
  background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
  border: 1px solid #86efac;
  border-radius: 12px;
  padding: 1.75rem;
  display: flex;
  align-items: flex-start;
  gap: 1.25rem;
  box-shadow: 0 4px 6px -1px rgba(22, 101, 52, 0.1);
  position: relative;
}

.confirmation-icon {
  font-size: 2.25rem;
  line-height: 1;
}

.confirmation-content {
  flex: 1;
  min-width: 0;
}

.confirmation-content h2 {
  margin: 0 0 0.4rem;
  color: #166534;
  font-size: 1.4rem;
}

.confirmation-order-id {
  margin: 0 0 0.5rem;
  color: #15803d;
  font-size: 0.95rem;
  word-break: break-all;
}

.confirmation-thankyou {
  margin: 0 0 0.35rem;
  color: #14532d;
  font-size: 1rem;
  line-height: 1.5;
}

.confirmation-contact {
  margin: 0 0 0.85rem;
  color: #166534;
  font-size: 0.92rem;
}

.confirmation-items {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.confirmation-chip {
  background-color: #ffffff;
  color: #166534;
  border: 1px solid #bbf7d0;
  border-radius: 9999px;
  padding: 0.25rem 0.75rem;
  font-size: 0.85rem;
  font-weight: 600;
}

.btn-dismiss-confirmation {
  border: 1px solid #86efac;
  background-color: #ffffff;
  color: #166534;
  border-radius: 6px;
  padding: 0.35rem 0.75rem;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.btn-dismiss-confirmation:hover {
  background-color: #f0fdf4;
  border-color: #4ade80;
}

/* Loading Skeletons & Spinners */
.loading-status-bar {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.9rem 1.25rem;
  margin-bottom: 1.5rem;
  color: #475569;
  font-size: 0.95rem;
  font-weight: 500;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.state-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 1rem;
  text-align: center;
  color: #64748b;
}

.spinner {
  width: 44px;
  height: 44px;
  border: 4px solid #e2e8f0;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 1rem;
}

.spinner-sm {
  width: 20px;
  height: 20px;
  border-width: 3px;
  margin-bottom: 0;
  flex-shrink: 0;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.skeleton-card {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.skeleton-image {
  width: 100%;
  height: 180px;
  background-color: #e2e8f0;
}

.skeleton-body {
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.skeleton-line {
  height: 14px;
  border-radius: 6px;
  background-color: #e2e8f0;
}

.skeleton-line.title {
  height: 20px;
  width: 75%;
  margin-bottom: 0.35rem;
}

.skeleton-line.short {
  width: 55%;
}

.skeleton-btn {
  height: 38px;
  border-radius: 8px;
  margin-top: 0.5rem;
  background-color: #e2e8f0;
}

.shimmer {
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* Error States & Retry Banner */
.error-card {
  background-color: #ffffff;
  border: 1px solid #fee2e2;
  border-radius: 12px;
  padding: 2rem;
  max-width: 460px;
  width: 100%;
  box-sizing: border-box;
  box-shadow: 0 4px 6px -1px rgba(239, 68, 68, 0.1);
}

.error-icon {
  font-size: 2.5rem;
}

.error-card h2 {
  margin: 0.5rem 0;
  color: #991b1b;
}

.error-message {
  margin: 0.5rem 0;
  color: #b91c1c;
  font-weight: 500;
}

.error-hint {
  margin: 0.5rem 0 0;
  font-size: 0.9rem;
  color: #64748b;
  line-height: 1.45;
}

.btn-retry {
  margin-top: 1.25rem;
  padding: 0.65rem 1.4rem;
  background-color: #dc2626;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-retry:hover {
  background-color: #b91c1c;
}

.api-error-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  border-radius: 10px;
  padding: 0.85rem 1.25rem;
  margin-bottom: 1.25rem;
  font-size: 0.92rem;
}

.api-error-text {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.btn-banner-retry {
  padding: 0.4rem 0.9rem;
  background-color: #dc2626;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.15s ease;
}

.btn-banner-retry:hover {
  background-color: #b91c1c;
}

/* Search & Teacher Filter Row */
.search-filter-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1rem;
  margin-bottom: 1.25rem;
  align-items: stretch;
}

/* Live Search Box */
.search-box-wrap {
  position: relative;
  display: flex;
  align-items: center;
  background-color: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  padding: 0.75rem 1.25rem;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  min-width: 0;
}

.search-box-wrap:focus-within {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.search-icon {
  font-size: 1.2rem;
  color: #64748b;
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  font-size: 1rem;
  color: #0f172a;
  margin-left: 0.75rem;
  background: transparent;
}

.search-input:focus-visible {
  outline: none;
}

.search-input::placeholder {
  color: #94a3b8;
}

.search-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #cbd5e1;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  margin-right: 0.5rem;
  flex-shrink: 0;
}

.btn-clear,
.btn-clear-teacher {
  background: none;
  border: none;
  color: #64748b;
  cursor: pointer;
  font-size: 1.05rem;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  flex-shrink: 0;
  transition: color 0.15s, background-color 0.15s;
}

.btn-clear:hover,
.btn-clear-teacher:hover {
  color: #0f172a;
  background-color: #f1f5f9;
}

/* Teacher Selector Control */
.teacher-filter-wrap {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background-color: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  padding: 0.5rem 0.9rem;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
  min-width: 0;
}

.teacher-filter-label {
  font-size: 0.9rem;
  font-weight: 700;
  color: #0f172a;
  white-space: nowrap;
  flex-shrink: 0;
}

.teacher-select {
  border: 1px solid #e2e8f0;
  background-color: #f8fafc;
  color: #0f172a;
  border-radius: 8px;
  padding: 0.45rem 0.75rem;
  font-size: 0.92rem;
  font-weight: 500;
  cursor: pointer;
  min-width: 185px;
  max-width: 100%;
  transition: border-color 0.15s ease;
}

.teacher-select:hover {
  border-color: #cbd5e1;
}

/* Sorting Controls Toolbar */
.sort-toolbar {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1.25rem 1.5rem;
  margin-bottom: 1.75rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.04);
}

.sort-group {
  border: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.85rem;
  min-width: 0;
}

.sort-heading {
  font-weight: 700;
  font-size: 0.95rem;
  color: #0f172a;
  padding: 0;
  float: left;
}

.sort-options {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.sort-radio-label {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.9rem;
  color: #334155;
  cursor: pointer;
  padding: 0.35rem 0.65rem;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  transition: all 0.15s ease;
  user-select: none;
}

.sort-radio-label:hover {
  background-color: #f1f5f9;
  border-color: #cbd5e1;
}

.sort-radio-label:has(input[type="radio"]:focus-visible) {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}

.sort-radio-label input[type="radio"] {
  accent-color: #2563eb;
  cursor: pointer;
}

.sort-radio-label input[type="radio"]:focus-visible {
  outline: none;
}

/* Catalog Header */
.catalog-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.25rem;
  border-bottom: 2px solid #e2e8f0;
  padding-bottom: 0.75rem;
}

.catalog-header h2 {
  margin: 0;
  font-size: 1.5rem;
  color: #0f172a;
}

.catalog-count {
  color: #64748b;
  font-size: 0.95rem;
  font-weight: 500;
}

/* No Results State */
.no-results-card {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 3.5rem 1.5rem;
  text-align: center;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
}

.no-results-icon {
  font-size: 3rem;
  display: block;
  margin-bottom: 0.75rem;
}

.no-results-card h3 {
  margin: 0 0 0.5rem;
  font-size: 1.3rem;
  color: #0f172a;
}

.no-results-card p {
  color: #64748b;
  margin: 0 0 1.5rem;
  font-size: 1rem;
}

.btn-clear-search {
  padding: 0.6rem 1.25rem;
  background-color: #2563eb;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-clear-search:hover {
  background-color: #1d4ed8;
}

/* Responsive Card Grid */
.lessons-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.5rem;
  transition: opacity 0.2s ease;
}

.lessons-grid.is-refreshing {
  opacity: 0.65;
}

/* Responsive adjustments */
@media (max-width: 900px) {
  .search-filter-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .teacher-filter-wrap {
    justify-content: space-between;
  }

  .teacher-select {
    flex: 1;
    min-width: 0;
  }
}

@media (max-width: 768px) {
  .sort-toolbar {
    flex-direction: column;
    align-items: flex-start;
  }

  .confirmation-card {
    flex-direction: column;
  }

  .btn-dismiss-confirmation {
    align-self: flex-end;
  }
}

@media (max-width: 640px) {
  .nav-container {
    flex-direction: column;
    align-items: stretch;
    padding: 0.75rem 1rem;
    gap: 0.75rem;
    text-align: center;
  }

  .brand {
    justify-content: center;
  }

  .brand-title {
    font-size: 1.15rem;
  }

  .cart-btn {
    width: 100%;
  }

  .main-content {
    padding: 1.25rem 1rem;
  }

  .search-box-wrap {
    padding: 0.65rem 0.9rem;
  }

  .search-input {
    font-size: 0.95rem;
    margin-left: 0.5rem;
  }

  .teacher-filter-wrap {
    padding: 0.65rem 0.9rem;
  }

  .sort-toolbar {
    padding: 1rem;
    gap: 1rem;
  }

  .sort-group {
    width: 100%;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .sort-options {
    width: 100%;
    gap: 0.5rem;
  }

  .sort-radio-label {
    flex: 1 1 auto;
    justify-content: center;
    font-size: 0.85rem;
    padding: 0.4rem 0.6rem;
  }

  .catalog-header {
    flex-direction: column;
    gap: 0.25rem;
  }

  .lessons-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  .api-error-banner {
    flex-direction: column;
    align-items: stretch;
  }

  .btn-banner-retry {
    width: 100%;
  }
}
</style>
