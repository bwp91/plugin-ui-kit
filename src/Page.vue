<script setup lang="ts">
/**
 * The page that all plugins share: logo, welcome page and tabs.
 */
import type { PluginUi, Tab } from './ui.js'

import { computed, onMounted, ref } from 'vue'

import ButtonRow from './components/ButtonRow.vue'
import { changeConfig, readConfig } from './config.js'
import { getHost, showError } from './host.js'

const props = defineProps<{ ui: PluginUi }>()

const stage = ref<'intro' | 'loading' | 'tabs'>('loading')
const currentId = ref('')
const visited = ref(new Set<string>())

const current = computed(() => props.ui.tabs.find(tab => tab.id === currentId.value))

/** A tab with `keep` stays on the page once it was open, and is only hidden. */
const drawnTabs = computed(() => props.ui.tabs.filter(tab =>
  tab.component && (tab.id === currentId.value || (tab.keep && visited.value.has(tab.id)))))

function openTab(id: string | undefined): void {
  const tab: Tab = props.ui.tabs.find(x => x.id === id) ?? props.ui.tabs[0]
  const host = getHost()
  stage.value = 'tabs'
  currentId.value = tab.id
  visited.value.add(tab.id)
  if (tab.settingsForm) {
    host.showSchemaForm()
  } else {
    host.hideSchemaForm()
  }
  // The `?.` is for Homebridge UI versions before v4.41.0
  if (tab.canSave === false) {
    host.disableSaveButton?.()
  } else {
    host.enableSaveButton?.()
  }
}

onMounted(async () => {
  try {
    let config = await readConfig()
    if (!config) {
      await changeConfig(newConfig => Object.assign(newConfig, props.ui.firstConfig))
      getHost().disableSaveButton?.()
      stage.value = 'intro'
      return
    }
    if (props.ui.prepare) {
      config = await changeConfig(props.ui.prepare)
    }
    openTab(typeof props.ui.opens === 'function'
      ? props.ui.opens(config)
      : props.ui.opens)
  } catch (error) {
    showError(error)
  } finally {
    getHost().hideSpinner()
  }
})
</script>

<template>
  <div class="uk-page">
    <p class="uk-logo">
      <img :src="ui.logo.src" :alt="`${ui.name} logo`" :style="{ width: ui.logo.width }">
    </p>

    <div v-if="stage === 'intro'" class="uk-intro">
      <p class="lead">
        Thank you for installing <strong>{{ ui.name }}</strong>
      </p>
      <component :is="ui.intro" v-if="ui.intro" />
      <p v-else>
        Enter your settings on the next page.
      </p>
      <ButtonRow>
        <button type="button" class="btn btn-primary" @click="openTab(ui.introOpens)">
          Continue &rarr;
        </button>
      </ButtonRow>
    </div>

    <template v-if="stage === 'tabs'">
      <div class="btn-group w-100 uk-tabs" role="group" aria-label="UI Menu">
        <button
          v-for="tab in ui.tabs"
          :key="tab.id"
          type="button"
          class="btn"
          :class="tab.id === currentId ? 'btn-elegant' : 'btn-primary'"
          :aria-current="tab.id === currentId ? 'page' : undefined"
          @click="openTab(tab.id)"
        >
          {{ tab.label }}
        </button>
      </div>

      <component :is="ui.banner" v-if="ui.banner" />

      <div v-for="tab in drawnTabs" v-show="tab === current" :key="tab.id" class="uk-tab">
        <component :is="tab.component" v-bind="tab.props" :active="tab === current" :plugin-name="ui.name" />
      </div>
    </template>
  </div>
</template>
