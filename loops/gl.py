"""An OpenGL context without a window, on the graphics card or on the CPU."""
import glob, os, sys

try:
    import moderngl
except ImportError:
    sys.exit('needs the Python packages moderngl, numpy and pillow (pip install moderngl numpy pillow)')


def context(software=False):
    """EGL context. software=True (or LOOP_SOFTWARE=1) takes Mesa's CPU renderer llvmpipe."""
    software = software or os.environ.get('LOOP_SOFTWARE') == '1'
    try:
        if not software:
            return moderngl.create_standalone_context(backend='egl')
        mesa = glob.glob('/usr/share/glvnd/egl_vendor.d/*mesa*.json')
        if mesa:                                          # keep other drivers out of the way
            os.environ['__EGL_VENDOR_LIBRARY_FILENAMES'] = mesa[0]
        for i in range(8):                                # the CPU renderer is one EGL device among others
            try:
                ctx = moderngl.create_standalone_context(backend='egl', device_index=i)
            except Exception:
                continue
            if 'llvmpipe' in ctx.info['GL_RENDERER']:
                return ctx
            ctx.release()
    except Exception as e:
        sys.exit(f'no OpenGL context through EGL: {e}')
    sys.exit('no llvmpipe renderer found, install Mesa (libegl-mesa0, libgl1-mesa-dri)')
