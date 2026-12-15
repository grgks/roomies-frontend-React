type Props = {
    fullScreen?: boolean;   // true: whole-app loading (AppRouter, Suspense). false: inline inside a page/tab
};

const LoadingSpinner = ({ fullScreen = true }: Props) => {
    // inline variant: no dark backdrop, no full height, so it doesn't flash over a light page
    const wrapper = fullScreen
        ? 'h-screen w-full flex items-center justify-center bg-slate-900'
        : 'w-full flex items-center justify-center py-16';

    const ring = fullScreen
        ? 'border-white/20 border-t-indigo-500'
        : 'border-slate-400/30 border-t-indigo-500';   // visible on light background

    return (
        <div className={wrapper}>
            <div className={`w-12 h-12 border-4 ${ring} rounded-full animate-spin`} />
        </div>
    );
};

export default LoadingSpinner;