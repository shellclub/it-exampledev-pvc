<template>
  <div>
    <v-card>
      <v-card-title class="d-flex flex-wrap align-center ga-2 pt-4">
        <v-icon icon="mdi-account-multiple-check" color="primary" />
        <span>มอบหมายกรรมการผู้ประเมิน</span>
        <v-spacer />
        <v-btn
          color="primary"
          prepend-icon="mdi-plus"
          :disabled="!periods.selectedId"
          @click="openForm(null)"
          >มอบหมายกรรมการ</v-btn
        >
      </v-card-title>

      <v-card-text>
        <v-row dense>
          <v-col cols="12" md="5"><PeriodSelect /></v-col>
          <v-col cols="12" md="4">
            <v-text-field
              v-model="search"
              label="ค้นหาผู้รับการประเมิน"
              prepend-inner-icon="mdi-magnify"
              clearable
              hide-details
            />
          </v-col>
          <v-col cols="12" md="3" class="d-flex align-center">
            <v-chip
              v-if="unassignedCount"
              color="warning"
              variant="tonal"
              prepend-icon="mdi-alert"
            >
              ยังไม่มีกรรมการ {{ unassignedCount }} คน
            </v-chip>
          </v-col>
        </v-row>
      </v-card-text>

      <v-data-table
        mobile-breakpoint="sm"
        :headers="headers"
        :items="filteredRows"
        :loading="loading"
        item-value="evaluatee.id"
        no-data-text="ไม่มีผู้รับการประเมิน"
        loading-text="กำลังโหลด..."
        :items-per-page="25"
      >
        <template #[`item.evaluatee`]="{ item }">
          <div class="font-weight-medium">{{ item.evaluatee.fullName }}</div>
          <div class="text-caption text-medium-emphasis">
            {{ item.evaluatee.position }} • {{ item.evaluatee.department }}
          </div>
        </template>

        <template #[`item.committees`]="{ item }">
          <div class="d-flex flex-wrap ga-1 py-2">
            <span
              v-if="!item.committees.length"
              class="text-medium-emphasis text-caption"
              >ยังไม่ได้มอบหมาย</span
            >
            <v-menu v-for="c in item.committees" :key="c.assignmentId">
              <template #activator="{ props }">
                <v-chip
                  v-bind="props"
                  :color="COMMITTEE_ROLES[c.committeeRole].color"
                  variant="tonal"
                  size="small"
                >
                  <v-icon
                    :icon="COMMITTEE_ROLES[c.committeeRole].icon"
                    start
                    size="small"
                  />
                  {{ c.evaluatorName }}
                  <v-icon
                    :icon="ASSIGNMENT_STATUS[c.status].icon"
                    :color="ASSIGNMENT_STATUS[c.status].color"
                    end
                    size="small"
                  />
                </v-chip>
              </template>
              <v-list density="compact" min-width="240">
                <v-list-item
                  :title="c.evaluatorName"
                  :subtitle="`${COMMITTEE_ROLES[c.committeeRole].label} • ${ASSIGNMENT_STATUS[c.status].label}`"
                />
                <v-divider />
                <v-list-item
                  v-if="c.committeeRole === 'member'"
                  prepend-icon="mdi-star"
                  title="ตั้งเป็นประธานกรรมการ"
                  :disabled="
                    c.status === 'submitted' ||
                    item.committees.some(x => x.committeeRole === 'chair')
                  "
                  @click="changeRole(c, 'chair')"
                />
                <v-list-item
                  v-else
                  prepend-icon="mdi-account"
                  title="เปลี่ยนเป็นกรรมการร่วม"
                  :disabled="c.status === 'submitted'"
                  @click="changeRole(c, 'member')"
                />
                <v-list-item
                  prepend-icon="mdi-close-circle"
                  title="ยกเลิกการมอบหมาย"
                  base-color="error"
                  :disabled="c.status === 'submitted'"
                  @click="askRemove(item, c)"
                />
              </v-list>
            </v-menu>
          </div>
        </template>

        <template #[`item.actions`]="{ item }">
          <v-btn
            size="small"
            variant="tonal"
            color="primary"
            prepend-icon="mdi-plus"
            @click="openForm(item.evaluatee.id)"
            >กรรมการ</v-btn
          >
        </template>
      </v-data-table>

      <v-card-text
        class="d-flex flex-wrap ga-3 text-caption text-medium-emphasis"
      >
        <span v-for="(s, key) in ASSIGNMENT_STATUS" :key="key">
          <v-icon :icon="s.icon" :color="s.color" size="small" /> {{ s.label }}
        </span>
        <span>• คลิกที่ชื่อกรรมการเพื่อเปลี่ยนบทบาทหรือยกเลิก</span>
      </v-card-text>
    </v-card>

    <AssignmentFormDialog
      v-model="formOpen"
      :period-id="periods.selectedId"
      :evaluatees="evaluatees"
      :evaluators="evaluators"
      :rows="rows"
      :default-evaluatee-id="formEvaluateeId"
      @saved="load"
    />

    <ConfirmDialog
      v-model="confirm.open"
      title="ยกเลิกการมอบหมาย"
      confirm-text="ยกเลิกการมอบหมาย"
      :loading="confirm.loading"
      @confirm="doRemove"
    >
      ยกเลิกให้ <b>{{ confirm.committee?.evaluatorName }}</b> ประเมิน
      <b>{{ confirm.row?.evaluatee.fullName }}</b> ใช่หรือไม่?
      <div
        v-if="confirm.committee?.status === 'draft'"
        class="text-warning mt-2"
      >
        คะแนนร่างที่กรรมการบันทึกไว้จะถูกลบ
      </div>
    </ConfirmDialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import api, { errorMessage } from '@/services/api';
import { usePeriodStore } from '@/stores/period';
import { useUiStore } from '@/stores/ui';
import { ASSIGNMENT_STATUS, COMMITTEE_ROLES } from '@/utils/labels';
import PeriodSelect from '@/components/PeriodSelect.vue';
import AssignmentFormDialog from '@/components/AssignmentFormDialog.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

const periods = usePeriodStore();
const ui = useUiStore();

const headers = [
  { title: 'ผู้รับการประเมิน', key: 'evaluatee', sortable: false },
  { title: 'คณะกรรมการ', key: 'committees', sortable: false },
  { title: '', key: 'actions', sortable: false, align: 'end', width: 120 },
];

const rows = ref([]);
const evaluatees = ref([]);
const evaluators = ref([]);
const loading = ref(false);
const search = ref('');

const filteredRows = computed(() => {
  const q = (search.value || '').trim().toLowerCase();
  if (!q) return rows.value;
  return rows.value.filter(r =>
    `${r.evaluatee.fullName} ${r.evaluatee.department}`
      .toLowerCase()
      .includes(q)
  );
});
const unassignedCount = computed(
  () => rows.value.filter(r => !r.committees.length).length
);

async function load() {
  if (!periods.selectedId) return;
  loading.value = true;
  try {
    // ใช้รายงานความคืบหน้า เพราะมีผู้รับการประเมินครบทุกคน (รวมคนที่ยังไม่ถูกมอบหมาย)
    const { data } = await api.get('/reports/progress', {
      params: { periodId: periods.selectedId },
    });
    rows.value = data.data.items;
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    loading.value = false;
  }
}

async function loadUsers() {
  const [ee, ev] = await Promise.all([
    api.get('/users', { params: { role: 'evaluatee', limit: 100 } }),
    api.get('/users', { params: { role: 'evaluator', limit: 100 } }),
  ]);
  evaluatees.value = ee.data.data.items;
  evaluators.value = ev.data.data.items;
}

onMounted(async () => {
  if (!periods.periods.length) await periods.load();
  load();
  loadUsers();
});
watch(() => periods.selectedId, load);

// ───── มอบหมาย ─────
const formOpen = ref(false);
const formEvaluateeId = ref(null);
function openForm(evaluateeId) {
  formEvaluateeId.value = evaluateeId;
  formOpen.value = true;
}

async function changeRole(committee, committeeRole) {
  try {
    await api.put(`/assignments/${committee.assignmentId}`, { committeeRole });
    ui.notify('เปลี่ยนบทบาทแล้ว');
    load();
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  }
}

// ───── ยกเลิก ─────
const confirm = reactive({
  open: false,
  row: null,
  committee: null,
  loading: false,
});
function askRemove(row, committee) {
  Object.assign(confirm, { open: true, row, committee, loading: false });
}
async function doRemove() {
  confirm.loading = true;
  try {
    await api.delete(`/assignments/${confirm.committee.assignmentId}`);
    ui.notify('ยกเลิกการมอบหมายแล้ว');
    confirm.open = false;
    load();
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    confirm.loading = false;
  }
}
</script>
