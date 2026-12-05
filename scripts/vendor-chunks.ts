// Shared by the web and extension builds. One entry chunk was ~800 kB, over Vite's
// 500 kB warning. Each library group becomes its own chunk.

export const vendorCodeSplitting = {
    groups: [
        {
            name: vendorChunkName,
            test: /[\\/]node_modules[\\/]/,
            debugName: 'vendor',
        },
    ],
};

function vendorChunkName(id: string): string | null {
    const pkg = npmPackageName(id);
    if (!pkg) {
        return 'vendor';
    }

    if (pkg === 'react' || pkg === 'react-dom' || pkg === 'scheduler') {
        return 'react';
    }
    if (pkg === 'motion' || pkg === 'framer-motion') {
        return 'motion';
    }
    if (pkg === 'gsap' || pkg === '@gsap/react') {
        return 'gsap';
    }
    if (pkg === '@react-spring/web' || pkg.startsWith('@react-spring/')) {
        return 'react-spring';
    }
    if (pkg === 'lucide-react') {
        return 'lucide';
    }
    if (pkg === 'radix-ui' || pkg.startsWith('@radix-ui/')) {
        return 'radix';
    }

    return 'vendor';
}

/** Last `node_modules/<pkg>` segment. Works with pnpm's `.pnpm/<id>/node_modules/<pkg>` layout. */
function npmPackageName(id: string): string | undefined {
    const normalized = id.replaceAll('\\', '/');
    const idx = normalized.lastIndexOf(NODE_MODULES);
    if (idx === -1) {
        return undefined;
    }

    const rest = normalized.slice(idx + NODE_MODULES.length);
    const [scopeOrName, maybeName] = rest.split('/');
    if (!scopeOrName || scopeOrName.startsWith('.')) {
        return undefined;
    }

    return scopeOrName.startsWith('@') && maybeName
        ? `${scopeOrName}/${maybeName}`
        : scopeOrName;
}

const NODE_MODULES = '/node_modules/';
