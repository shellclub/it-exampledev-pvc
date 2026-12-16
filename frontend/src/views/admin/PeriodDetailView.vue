<template>
  <div>
    <v-btn
      variant="text"
      prepend-icon="mdi-arrow-left"
      :to="{ name: 'admin-periods' }"
      class="mb-2"
      >รอบการประเมินทั้งหมด</v-btn
    >

    <v-skeleton-loader v-if="loading && !period" type="card, list-item@3" />

    <template v-if="period">
      <!-- ข้อมูลรอบ + น้ำหนักรวม -->
      <v-card class="mb-4">
        <v-card-text class="d-flex flex-wrap align-center ga-4">
          <div class="flex-grow-1">
            <div class="d-flex align-center ga-2 flex-wrap">
              <h2 class="text-h6">{{ period.name }}</h2>
              <v-chip
                :color="PERIOD_STATUS[period.status].color"
                size="small"
                variant="flat"
              >
                {{ PERIOD_STATUS[period.status].label }}
              </v-chip>
            </div>
            <div class="text-body-2 text-medium-emphasis">
              <v-icon icon="mdi-calendar" size="small" />
              {{ formatDate(period.startDate, 'long') }} –
              {{ formatDate(period.endDate, 'long') }}
            </div>
          </div>
          <div style="min-width: 220px">
            <div class="d-flex justify-space-between text-body-2 mb-1">
              <span>น้ำหนักคะแนนรวม</span>
              <b :class="weightComplete ? 'text-success' : 'text-warning'"
                >{{ formatNumber(period.totalWeight) }} / 100</b
              >
            </div>
            <v-progress-linear
              :model-value="period.totalWeight"
              :color="weightComplete ? 'success' : 'warning'"
              height="10"
              rounded
            />
            <div v-if="!weightComplete" class="text-caption text-warning mt-1">
              ควรกำหนดน้ำหนักรวมให้ครบ 100
            </div>
          </div>
        </v-card-text>
      </v-card>

      <div class="d-flex flex-wrap align-center ga-2 mb-3">
        <h3 class="text-subtitle-1 font-weight-bold">
          หัวข้อการประเมิน ({{ period.topics.length }})
        </h3>
        <v-spacer />
        <v-btn
          color="primary"
          variant="tonal"
          prepend-icon="mdi-plus"
          @click="openTopic(null)"
          >เพิ่มหัวข้อ</v-btn
        >
        <v-btn
          color="primary"
          prepend-icon="mdi-target"
          :disabled="!period.topics.length"
          @click="openIndicator(null, period.topics[0]?.id)"
        >
          เพิ่มตัวชี้วัด
        </v-btn>
      </div>

      <v-alert v-if="!period.topics.length" type="info" variant="tonal"
        >เริ่มจากเพิ่มหัวข้อการประเมิน แล้วเพิ่มตัวชี้วัดในแต่ละหัวข้อ</v-alert
      >

      <v-expansion-panels v-model="openPanels" multiple variant="accordion">
        <v-expansion-panel
          v-for="(topic, index) in period.topics"
          :key="topic.id"
          :value="topic.id"
        >
          <v-expansion-panel-title>
            <div class="d-flex align-center flex-grow-1 ga-2 mr-2">
              <v-avatar color="primary" size="28" class="text-caption">{{
                index + 1
              }}</v-avatar>
              <span class="font-weight-medium">{{ topic.name }}</span>
              <v-spacer />
              <v-chip size="small" variant="tonal"
                >{{ topic.indicators.length }} ตัวชี้วัด</v-chip
              >
              <v-chip
                size="small"
                variant="tonal"
                color="primary"
                class="d-none d-sm-flex"
              >
                น้ำหนัก {{ formatNumber(sumWeight(topic)) }}
              </v-chip>
            </div>
          </v-expansion-panel-title>

          <v-expansion-panel-text>
            <div class="d-flex justify-end ga-1 mb-2">
              <v-btn
                size="small"
                variant="text"
                prepend-icon="mdi-plus"
                @click="openIndicator(null, topic.id)"
                >ตัวชี้วัด</v-btn
              >
              <v-btn
                size="small"
                variant="text"
                prepend-icon="mdi-pencil"
                @click="openTopic(topic)"
                >แก้ไขหัวข้อ</v-btn
              >
              <v-btn
                size="small"
                variant="text"
                color="error"
                prepend-icon="mdi-delete"
                @click="askDelete('topic', topic)"
                >ลบหัวข้อ</v-btn
              >
            </div>

            <!-- จอมือถือ: แสดงเป็นรายการ (ตารางหลายคอลัมน์จะถูกบีบจนอ่านไม่ได้) -->
            <div v-if="smAndDown">
              <div
                v-if="!topic.indicators.length"
                class="text-center text-medium-emphasis py-4"
              >
                ยังไม่มีตัวชี้วัด
              </div>
              <v-sheet
                v-for="(ind, i) in topic.indicators"
                :key="ind.id"
                border
                rounded
                class="pa-3 mb-2"
              >
                <div class="d-flex align-start ga-2">
                  <div class="flex-grow-1">
                    <div class="font-weight-medium">
                      {{ index + 1 }}.{{ i + 1 }} {{ ind.name }}
                    </div>
                    <div
                      v-if="ind.description"
                      class="text-caption text-medium-emphasis"
                    >
                      {{ ind.description }}
                    </div>
                  </div>
                  <v-btn
                    icon="mdi-pencil"
                    size="small"
                    variant="text"
                    title="แก้ไข"
                    @click="openIndicator(ind)"
                  />
                  <v-btn
                    icon="mdi-delete"
                    size="small"
                    variant="text"
                    color="error"
                    title="ลบ"
                    @click="askDelete('indicator', ind)"
                  />
                </div>
                <div class="d-flex flex-wrap ga-1 mt-2">
                  <v-chip size="small" variant="tonal" color="primary">
                    น้ำหนัก {{ formatNumber(ind.weight) }}
                  </v-chip>
                  <v-chip
                    size="small"
                    variant="tonal"
                    :prepend-icon="EVAL_TYPES[ind.evalType].icon"
                  >
                    {{ EVAL_TYPES[ind.evalType].label }}
                  </v-chip>
                  <v-chip
                    size="small"
                    variant="tonal"
                    :prepend-icon="EVIDENCE_TYPES[ind.evidenceType].icon"
                  >
                    {{ EVIDENCE_TYPES[ind.evidenceType].label }}
                  </v-chip>
                </div>
              </v-sheet>
            </div>

            <v-table v-else density="comfortable" class="border rounded">
              <thead>
                <tr>
                  <th style="width: 48px">#</th>
                  <th>ตัวชี้วัด</th>
                  <th class="text-center">น้ำหนัก</th>
                  <th>รูปแบบ</th>
                  <th class="d-none d-md-table-cell">หลักฐาน</th>
                  <th class="text-end" style="width: 100px"></th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!topic.indicators.length">
                  <td colspan="6" class="text-center text-medium-emphasis py-4">
                    ยังไม่มีตัวชี้วัด
                  </td>
                </tr>
                <tr v-for="(ind, i) in topic.indicators" :key="ind.id">
                  <td>{{ index + 1 }}.{{ i + 1 }}</td>
                  <td class="py-2">
                    <div class="font-weight-medium">{{ ind.name }}</div>
                    <div
                      v-if="ind.description"
                      class="text-caption text-medium-emphasis"
                    >
                      {{ ind.description }}
                    </div>
                  </td>
                  <td class="text-center">{{ formatNumber(ind.weight) }}</td>
                  <td>
                    <v-chip
                      size="small"
                      :prepend-icon="EVAL_TYPES[ind.evalType].icon"
                      variant="tonal"
                    >
                      {{ EVAL_TYPES[ind.evalType].label }}
                    </v-chip>
                  </td>
                  <td class="d-none d-md-table-cell">
                    <v-icon
                      :icon="EVIDENCE_TYPES[ind.evidenceType].icon"
                      size="small"
                      class="mr-1"
                    />
                    {{ EVIDENCE_TYPES[ind.evidenceType].label }}
                  </td>
                  <td class="text-end text-no-wrap">
                    <v-btn
                      icon="mdi-pencil"
                      size="small"
                      variant="text"
                      title="แก้ไข"
                      @click="openIndicator(ind)"
                    />
                    <v-btn
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      title="ลบ"
                      @click="askDelete('indicator', ind)"
                    />
                  </td>
                </tr>
              </tbody>
            </v-table>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </template>

    <!-- ฟอร์มหัวข้อ (สั้น จึงเขียนในหน้านี้เลย) -->
    <v-dialog v-model="topicForm.open" max-width="520" persistent>
      <v-card>
        <v-card-title>{{
          topicForm.topic ? 'แก้ไขหัวข้อ' : 'เพิ่มหัวข้อการประเมิน'
        }}</v-card-title>
        <v-form @submit.prevent="saveTopic">
          <v-card-text>
            <v-text-field
              v-model="topicName"
              v-bind="topicNameProps"
              label="ชื่อหัวข้อ *"
              autofocus
            />
          </v-card-text>
          <v-card-actions class="px-6 pb-4">
            <v-spacer />
            <v-btn variant="text" @click="topicForm.open = false">ยกเลิก</v-btn>
            <v-btn
              type="submit"
              color="primary"
              variant="flat"
              :loading="topicSubmitting"
              >บันทึก</v-btn
            >
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <IndicatorFormDialog
      v-if="period"
      v-model="indicatorForm.open"
      :indicator="indicatorForm.indicator"
      :default-topic-id="indicatorForm.topicId"
      :topics="period.topics"
      :total-weight="period.totalWeight"
      @saved="load"
    />

    <ConfirmDialog
      v-model="confirm.open"
      :title="confirm.type === 'topic' ? 'ลบหัวข้อ' : 'ลบตัวชี้วัด'"
      confirm-text="ลบ"
      :loading="confirm.loading"
      @confirm="doDelete"
    >
      ต้องการลบ <b>{{ confirm.item?.name }}</b> ใช่หรือไม่?
      <div v-if="confirm.type === 'topic'" class="text-warning mt-2">
        ตัวชี้วัดทั้งหมดในหัวข้อนี้จะถูกลบด้วย
      </div>
      <div class="text-medium-emphasis mt-2">
        คะแนนและหลักฐานที่บันทึกไว้กับตัวชี้วัดจะถูกลบด้วย
      </div>
    </ConfirmDialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useDisplay } from 'vuetify';
import { useForm } from 'vee-validate';
import api, { applyServerErrors, errorMessage } from '@/services/api';
import { topicSchema } from '@/schemas';
import { useUiStore } from '@/stores/ui';
import { EVAL_TYPES, EVIDENCE_TYPES, PERIOD_STATUS } from '@/utils/labels';
import { formatDate, formatNumber } from '@/utils/format';
import IndicatorFormDialog from '@/components/IndicatorFormDialog.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

const route = useRoute();
const { smAndDown } = useDisplay();
const ui = useUiStore();

const period = ref(null);
const loading = ref(false);
const openPanels = ref([]);

const weightComplete = computed(() => period.value?.totalWeight === 100);
const sumWeight = topic => topic.indicators.reduce((s, i) => s + i.weight, 0);

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get(`/periods/${route.params.id}`);
    period.value = data.data;
    if (!openPanels.value.length)
      openPanels.value = data.data.topics.map(t => t.id);
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    loading.value = false;
  }
}
onMounted(load);

// ───── หัวข้อ ─────
const topicForm = reactive({ open: false, topic: null });
const {
  handleSubmit: handleTopic,
  defineField,
  isSubmitting: topicSubmitting,
  setFieldError,
  resetForm,
} = useForm({ validationSchema: topicSchema });
const [topicName, topicNameProps] = defineField('name', {
  props: s => ({ 'error-messages': s.errors }),
});

function openTopic(topic) {
  topicForm.topic = topic;
  resetForm({ values: { name: topic?.name || '' } });
  topicForm.open = true;
}

const saveTopic = handleTopic(async values => {
  try {
    if (topicForm.topic) {
      await api.put(`/topics/${topicForm.topic.id}`, values);
    } else {
      const { data } = await api.post('/topics', {
        ...values,
        periodId: period.value.id,
      });
      openPanels.value.push(data.data.id);
    }
    ui.notify('บันทึกหัวข้อแล้ว');
    topicForm.open = false;
    load();
  } catch (err) {
    if (!applyServerErrors(err, setFieldError))
      ui.notify(errorMessage(err), 'error');
  }
});

// ───── ตัวชี้วัด ─────
const indicatorForm = reactive({ open: false, indicator: null, topicId: null });
function openIndicator(indicator, topicId = null) {
  Object.assign(indicatorForm, { open: true, indicator, topicId });
}

// ───── ลบ ─────
const confirm = reactive({ open: false, type: '', item: null, loading: false });
function askDelete(type, item) {
  Object.assign(confirm, { open: true, type, item, loading: false });
}
async function doDelete() {
  confirm.loading = true;
  try {
    await api.delete(
      `/${confirm.type === 'topic' ? 'topics' : 'indicators'}/${confirm.item.id}`
    );
    ui.notify('ลบแล้ว');
    confirm.open = false;
    load();
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    confirm.loading = false;
  }
}
</script>
