<script setup lang="ts">
/** A table with a grey line of titles. The rows are normal `<tr>`s. On a small screen it can be moved sideways. */
defineProps<{
  /** The titles. `end` puts numbers on the right. */
  columns: (string | { text: string, end?: boolean })[]
}>()
</script>

<template>
  <div class="uk-table-box">
    <table class="table uk-table">
      <thead>
        <tr class="table-active">
          <th
            v-for="(column, index) in columns"
            :key="index"
            scope="col"
            :class="{ 'text-end': typeof column === 'object' && column.end }"
          >
            {{ typeof column === 'object' ? column.text : column }}
          </th>
        </tr>
      </thead>
      <tbody>
        <slot />
      </tbody>
    </table>
  </div>
</template>
