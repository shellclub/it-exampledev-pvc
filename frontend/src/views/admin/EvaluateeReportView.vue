<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-2 mb-3 no-print">
      <v-btn variant="text" prepend-icon="mdi-arrow-left" @click="router.back()"
        >ย้อนกลับ</v-btn
      >
      <v-spacer />
      <v-btn
        color="primary"
        prepend-icon="mdi-printer"
        :disabled="!report"
        @click="print"
        >พิมพ์ / บันทึกเป็น PDF</v-btn
      >
    </div>

    <v-skeleton-loader v-if="loading" type="article, table" />
    <v-alert v-else-if="error" type="error" variant="tonal">{{
      error
    }}</v-alert>
    <v-card v-else-if="report" class="pa-4 pa-md-6 print-flat">
      <EvaluateeReport :report="report" />
    </v-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api, { errorMessage } from '@/services/api';
import EvaluateeReport from '@/components/EvaluateeReport.vue';

const route = useRoute();
const router = useRouter();
const report = ref(null);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    const { data } = await api.get(`/reports/evaluatees/${route.params.id}`, {
      params: { periodId: route.query.periodId || undefined },
    });
    report.value = data.data;
    document.title = `รายงาน ${data.data.evaluatee.fullName} | ระบบประเมินบุคลากร`;
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    loading.value = false;
  }
});

// ใช้ระบบพิมพ์ของเบราว์เซอร์ → เลือก "บันทึกเป็น PDF" ได้ (ไม่ต้องใช้ library เพิ่ม)
const print = () => window.print();
</script>
