<script setup lang="ts">
/**
 * MoodPicker – Karte "Worauf hast du Lust?" mit drei MoodSlidern (Variante 4 der Studie).
 * Ablage: components/MoodPicker.vue (MoodSlider.vue daneben in components/).
 * v-model liefert { energie, sozial, abenteuer } als Stufen 0–4.
 */
import MoodSlider from './MoodSlider.vue'

const mood = defineModel<{ energie: number; sozial: number; abenteuer: number }>({
  default: () => ({ energie: 3, sozial: 2, abenteuer: 4 }),
})
</script>

<template>
  <section class="mood-picker">
    <h2 class="mood-picker__title">Worauf hast du Lust?</h2>

    <div class="mood-picker__row">
      <MoodSlider
        v-model="mood.energie"
        label="Energie"
        :words="['Sofa', 'Gemütlich', 'Locker', 'Aktiv', 'Vollgas']"
      >
        <template #icon>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />
          </svg>
        </template>
      </MoodSlider>

      <MoodSlider
        v-model="mood.sozial"
        label="Sozial"
        :words="['Allein', 'Zu zweit', 'Kleine Runde', 'Gruppe', 'Party']"
      >
        <template #icon>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </template>
      </MoodSlider>

      <MoodSlider
        v-model="mood.abenteuer"
        label="Abenteuer"
        :words="['Vertraut', 'Bekannt', 'Etwas Neues', 'Unbekannt', 'Ins Blaue']"
      >
        <template #icon>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
          </svg>
        </template>
      </MoodSlider>
    </div>
  </section>
</template>

<style scoped>
.mood-picker {
  box-sizing: border-box;
  max-width: 420px;
  padding: 40px 28px 28px;
  background: #f3efe3;
  color: #4e3f3a;
  font-family: Nunito, system-ui, sans-serif;
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.mood-picker__title {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  line-height: 1.3;
}

.mood-picker__row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.mood-picker__row > * {
  flex: 1 1 0;
  min-width: 0;
}
</style>
