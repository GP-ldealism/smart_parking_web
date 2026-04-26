<script setup lang="ts">
import { ref } from 'vue'
import { pushCoupon, type CouponPushDTO } from '../api/admin/adminCoupon'
import { message } from 'ant-design-vue'
import dayjs from 'dayjs'

const formState = ref<CouponPushDTO>({
  name: '',
  type: 0,
  value: 10,
  minAmount: 0,
  startTime: dayjs(),
  endTime: dayjs().add(30, 'day'),
  code: '',
  pushScope: 0,
  userIds: []
})

const loading = ref(false)
const userIdsInput = ref('')

const handleSubmit = async () => {
  if (!formState.value.name) {
    message.error('请输入优惠券名称')
    return
  }
  if (formState.value.value === undefined || formState.value.value < 0) {
    message.error('请输入有效的优惠值')
    return
  }
  if (!formState.value.startTime || !formState.value.endTime) {
    message.error('请选择有效期')
    return
  }
  if (dayjs(formState.value.endTime).isBefore(dayjs(formState.value.startTime)) || dayjs(formState.value.endTime).isSame(dayjs(formState.value.startTime))) {
    message.error('结束时间必须大于开始时间')
    return
  }
  if (formState.value.pushScope === 1 && !userIdsInput.value.trim()) {
    message.error('请输入指定用户ID')
    return
  }

  loading.value = true
  try {
    const submitData: CouponPushDTO = {
      ...formState.value,
      startTime: dayjs(formState.value.startTime).toISOString(),
      endTime: dayjs(formState.value.endTime).toISOString()
    }

    if (formState.value.pushScope === 1) {
      submitData.userIds = userIdsInput.value.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id))
    }

    const response = await pushCoupon(submitData)
    if (response.code === 20000) {
      message.success('优惠券推送成功')
      resetForm()
    } else {
      message.error(response.message || '优惠券推送失败')
    }
  } catch (error: any) {
    message.error('优惠券推送失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  formState.value = {
    name: '',
    type: 0,
    value: 10,
    minAmount: 0,
    startTime: dayjs(),
    endTime: dayjs().add(30, 'day'),
    code: '',
    pushScope: 0,
    userIds: []
  }
  userIdsInput.value = ''
}

const getTypeText = (type: number) => {
  switch (type) {
    case 0: return '满减'
    case 1: return '折扣'
    case 2: return '时长'
    default: return '-'
  }
}
</script>

<template>
  <div class="coupon-push">
    <div class="page-header">
      <h1>优惠券推送</h1>
      <p class="page-description">创建优惠券并通过WebSocket推送给用户</p>
    </div>

    <a-card class="form-container">
      <h2>基本信息</h2>
      <a-form layout="vertical">
        <a-form-item label="优惠券名称" required>
          <a-input
            v-model:value="formState.name"
            placeholder="请输入优惠券名称，如：新用户专享优惠券"
          />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="优惠券类型" required>
              <a-select v-model:value="formState.type" :options="[
                { label: '满减', value: 0 },
                { label: '折扣', value: 1 },
                { label: '时长', value: 2 }
              ]" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="优惠值" required>
              <a-input-number
                v-model:value="formState.value"
                placeholder="优惠值"
                :min="0"
                :precision="2"
                style="width: 100%"
              />
              <div class="input-hint">{{ getTypeText(formState.type) }}金额/折扣/时长</div>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="最低消费">
          <a-input-number
            v-model:value="formState.minAmount"
            placeholder="最低消费金额（0表示无限制）"
            :min="0"
            :precision="2"
            style="width: 100%"
          />
          <div class="input-hint">满多少元可用</div>
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="开始时间" required>
              <a-date-picker
                v-model:value="formState.startTime"
                show-time
                format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="结束时间" required>
              <a-date-picker
                v-model:value="formState.endTime"
                show-time
                format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="优惠码">
          <a-input
            v-model:value="formState.code"
            placeholder="留空自动生成"
          />
        </a-form-item>
        <a-form-item label="推送范围" required>
          <a-radio-group v-model:value="formState.pushScope">
            <a-radio :value="0">所有用户</a-radio>
            <a-radio :value="1">指定用户</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item v-if="formState.pushScope === 1" label="用户ID" required>
          <a-textarea
            v-model:value="userIdsInput"
            placeholder="请输入用户ID，多个ID用逗号分隔"
            :rows="3"
          />
          <div class="input-hint">多个用户ID用逗号分隔，例如：1,2,3</div>
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSubmit" :loading="loading">
              立即推送
            </a-button>
            <a-button @click="resetForm">重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>
  </div>
</template>

<style scoped>
.coupon-push {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.page-header {
  margin-bottom: 30px;
}

.page-header h1 {
  margin: 0;
  color: #333;
}

.page-description {
  margin: 0;
  color: #666;
  font-size: 14px;
}

.form-container {
  margin-bottom: 20px;
}

.form-container h2 {
  margin: 0 0 20px 0;
  color: #333;
  font-size: 18px;
  font-weight: 600;
}

.input-hint {
  margin-top: 6px;
  color: #999;
  font-size: 12px;
}
</style>
