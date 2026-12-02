<template>
  <article
    class="lesson-card"
    :class="{ 'is-sold-out': lesson.space === 0 }"
  >
    <!-- Card Image with Object-Fit: Contain & Soft Background -->
    <div class="card-image-wrap">
      <img
        :src="getLessonImageUrl(lesson.image)"
        :alt="`${lesson.topic} lesson icon`"
        class="lesson-image"
        @error="handleLessonImageError($event, lesson.topic)"
      />
      <span v-if="lesson.space === 0" class="sold-out-badge" aria-label="Sold out">Sold Out</span>
      <span v-else-if="lesson.space <= 2" class="low-stock-badge">Only {{ lesson.space }} left!</span>
    </div>

    <!-- Card Body -->
    <div class="card-body">
      <h3 class="lesson-topic">{{ lesson.topic }}</h3>

      <div class="lesson-details">
        <p v-if="teacherDisplay" class="detail-row">
          <span class="detail-label"><span aria-hidden="true">👩‍🏫</span> Teacher:</span>
          <span class="detail-value teacher-name">{{ teacherDisplay }}</span>
        </p>

        <p class="detail-row">
          <span class="detail-label"><span aria-hidden="true">📍</span> Location:</span>
          <span class="detail-value">{{ lesson.location }}</span>
        </p>

        <p class="detail-row">
          <span class="detail-label"><span aria-hidden="true">🏷️</span> Price:</span>
          <span class="detail-value price-tag">£{{ lesson.price }}</span>
        </p>

        <p class="detail-row">
          <span class="detail-label"><span aria-hidden="true">🪑</span> Spaces:</span>
          <span
            class="detail-value space-tag"
            :class="{ 'no-space': lesson.space === 0, 'low-space': lesson.space > 0 && lesson.space <= 2 }"
          >
            {{ lesson.space > 0 ? `${lesson.space} available` : 'Sold Out' }}
          </span>
        </p>

        <p v-if="enrolment !== null" class="detail-row">
          <span class="detail-label"><span aria-hidden="true">👥</span> Enrolled:</span>
          <span class="detail-value enrolled-tag">{{ enrolment }} booked</span>
        </p>
      </div>
    </div>

    <!-- Card Footer -->
    <div class="card-footer">
      <button
        type="button"
        class="btn-add-cart"
        :disabled="lesson.space === 0"
        :aria-label="lesson.space > 0 ? `Add ${lesson.topic} to cart (${lesson.space} spaces left)` : `${lesson.topic} is sold out`"
        @click="$emit('add-to-cart', lesson)"
      >
        <span v-if="lesson.space > 0">Add to Cart</span>
        <span v-else>Sold Out</span>
      </button>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue';
import { getLessonImageUrl } from '../services/apiService';
import { handleLessonImageError } from '../utils/imageFallback';

const props = defineProps({
  lesson: {
    type: Object,
    required: true
  },
  enrolment: {
    type: Number,
    default: null
  }
});

defineEmits(['add-to-cart']);

const teacherDisplay = computed(() => {
  const firstName = props.lesson.teacher?.firstName ?? props.lesson.firstName;
  const lastName = props.lesson.teacher?.lastName ?? props.lesson.lastName;
  if (!firstName && !lastName) return null;
  return [firstName, lastName].filter(Boolean).join(' ').trim();
});
</script>

<style scoped>
/* Lesson Card */
.lesson-card {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-width: 0;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
}

.lesson-card:hover:not(.is-sold-out) {
  transform: translateY(-3px);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.08);
}

.lesson-card.is-sold-out {
  opacity: 0.75;
  border-color: #cbd5e1;
  background-color: #f8fafc;
}

/* Card Image Wrap with Object-Fit: Contain & Soft Background */
.card-image-wrap {
  position: relative;
  width: 100%;
  height: 180px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem;
  box-sizing: border-box;
  overflow: hidden;
  border-bottom: 1px solid #e2e8f0;
}

.lesson-image {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  transition: transform 0.3s ease;
}

.lesson-card:hover:not(.is-sold-out) .lesson-image {
  transform: scale(1.06);
}

.sold-out-badge {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  background-color: #ef4444;
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.25rem 0.6rem;
  border-radius: 9999px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
}

.low-stock-badge {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  background-color: #f59e0b;
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.25rem 0.6rem;
  border-radius: 9999px;
  letter-spacing: 0.02em;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
}

/* Card Body */
.card-body {
  padding: 1.25rem;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.lesson-topic {
  margin: 0 0 1rem;
  font-size: 1.2rem;
  font-weight: 700;
  color: #0f172a;
}

.lesson-details {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: auto;
}

.detail-row {
  margin: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.92rem;
}

.detail-label {
  color: #64748b;
  flex-shrink: 0;
}

.detail-value {
  font-weight: 600;
  color: #1e293b;
  text-align: right;
  word-break: break-word;
}

.teacher-name {
  color: #334155;
}

.price-tag {
  color: #059669;
  font-size: 1.1rem;
  font-weight: 700;
}

.space-tag {
  color: #0284c7;
}

.space-tag.low-space {
  color: #d97706;
}

.space-tag.no-space {
  color: #dc2626;
  font-weight: 700;
}

.enrolled-tag {
  color: #6366f1;
  font-size: 0.88rem;
}

/* Card Footer */
.card-footer {
  padding: 0 1.25rem 1.25rem;
}

.btn-add-cart {
  width: 100%;
  padding: 0.7rem;
  background-color: #2563eb;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-add-cart:hover:not(:disabled) {
  background-color: #1d4ed8;
}

.btn-add-cart:focus-visible {
  outline: 3px solid #1d4ed8;
  outline-offset: 2px;
}

.btn-add-cart:disabled {
  background-color: #cbd5e1;
  color: #64748b;
  cursor: not-allowed;
}
</style>
