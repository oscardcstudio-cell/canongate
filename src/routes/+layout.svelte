<script lang="ts">
	import '#lib/ui/tokens.css';
	import '#lib/ui/fiches.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

{@render children()}
