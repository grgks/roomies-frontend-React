const RoomiesLogo = () => {
    return (
        <>
            <img
                // transparent WebP (light "THE" for the dark header): no mixBlendMode needed anymore
                src="/roomies-logo-light.webp"
                alt="Roomies"
                // intrinsic size of the file: reserves the space (no CLS) and keeps the real aspect ratio
                width={480}
                height={173}
                // same 180px width as before; height follows the file's ratio (~65px)
                // drop-shadow follows the logo's shape (not the box): separates the purple parts from the purple header
                className="w-[180px] h-auto m-2 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
            />
        </>
    )
}

export default RoomiesLogo;