"""Rotations for many frames at once: matrices (..., 3, 3), quaternions (..., 4) as x, y, z, w."""
import numpy as np


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def T(m):
    return np.swapaxes(m, -1, -2)


def frame(y, z):
    """The rotation whose y axis lies along y and whose z axis lies as near to z as it can."""
    y = unit(np.asarray(y, float))
    z = np.asarray(z, float)
    x = unit(np.cross(y, z))
    return np.stack([x, y, np.cross(x, y)], -1)


def to_quat(m):
    m = np.asarray(m)
    t = np.stack([
        1 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] + m[..., 1, 1] - m[..., 2, 2],
        1 - m[..., 0, 0] - m[..., 1, 1] + m[..., 2, 2], 1 + m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2]], -1)
    k = t.argmax(-1)
    a = m[..., 2, 1] - m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0], m[..., 1, 0] - m[..., 0, 1]
    b = m[..., 0, 1] + m[..., 1, 0], m[..., 0, 2] + m[..., 2, 0], m[..., 1, 2] + m[..., 2, 1]
    q = np.stack([
        np.stack([t[..., 0], b[0], b[1], a[0]], -1), np.stack([b[0], t[..., 1], b[2], a[1]], -1),
        np.stack([b[1], b[2], t[..., 2], a[2]], -1), np.stack([a[0], a[1], a[2], t[..., 3]], -1)], -2)
    return unit(np.take_along_axis(q, k[..., None, None], -2)[..., 0, :])


def to_mat(q):
    x, y, z, w = np.moveaxis(unit(q), -1, 0)
    return np.stack([
        np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
        np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
        np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def mul(a, b):
    ax, ay, az, aw = np.moveaxis(np.asarray(a), -1, 0)
    bx, by, bz, bw = np.moveaxis(np.asarray(b), -1, 0)
    return np.stack([
        aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
        aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def inv(q):
    return np.asarray(q) * [-1, -1, -1, 1]


def turn(axis, angle):
    """Quaternion of a turn by `angle` radians."""
    axis = unit(np.asarray(axis, float))
    a = np.asarray(angle, float)[..., None] / 2
    return np.concatenate([np.broadcast_to(axis, a.shape[:-1] + (3,)) * np.sin(a), np.cos(a)], -1)


def log(q):
    """Turn as a vector: axis times angle."""
    q = np.where(np.asarray(q)[..., 3:] < 0, -np.asarray(q), q)
    s = np.linalg.norm(q[..., :3], axis=-1, keepdims=True)
    a = 2 * np.arctan2(s, q[..., 3:])
    return np.where(s > 1e-9, q[..., :3] / np.maximum(s, 1e-12) * a, 2 * q[..., :3])


def exp(v):
    a = np.linalg.norm(v, axis=-1, keepdims=True)
    k = np.where(a > 1e-9, np.sin(a / 2) / np.maximum(a, 1e-12), 0.5)
    return np.concatenate([v * k, np.cos(a / 2)], -1)


def steady(q):
    """The same turns with signs that do not flip from one frame to the next (time is axis 0)."""
    q = np.array(q)
    d = (q[1:] * q[:-1]).sum(-1)
    s = np.cumprod(np.where(d < 0, -1.0, 1.0), 0)
    q[1:] *= s[..., None]
    return q


def slerp(a, b, t):
    """Between a and b; t broadcasts over the leading axes."""
    d = mul(inv(a), b)
    return mul(a, exp(log(d) * np.asarray(t)[..., None]))


def between(a, b):
    """The shortest turn that takes direction a to direction b (matrices)."""
    a, b = unit(np.asarray(a, float)), unit(np.asarray(b, float))
    q = np.concatenate([np.cross(a, b), 1 + (a * b).sum(-1, keepdims=True)], -1)
    return to_mat(q)
