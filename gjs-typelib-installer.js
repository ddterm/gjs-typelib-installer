/**
 * Find and install OS packages for missing `gi://` imports.
 *
 * @module gjs-typelib-installer.js
 */

// SPDX-FileCopyrightText: 2025 Aleksandr Mezin <mezin.alexander@gmail.com>
//
// SPDX-License-Identifier: MIT

import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Gi from 'gi';

/**
 * Extract the version prefix by removing the last component.
 *
 * @param {string} version - The version string.
 * @returns {string} The version prefix without the last component, or an empty string.
 */
function getVersionPrefix(version) {
    const index = version.lastIndexOf('.');

    return index === -1 ? '' : version.slice(0, index);
}

/**
 * Get the list of OS identifiers (from /etc/os-release) for package resolution.
 * Generates version-specific IDs (e.g., "debian:12", "debian:11")
 * and includes ID_LIKE entries for derivative distributions.
 *
 * @returns {string[]} The list of OS identifiers.
 */
function getOsIds() {
    const osIds = [];
    const osId = GLib.get_os_info('ID');
    const osVersionId = GLib.get_os_info('VERSION_ID');

    if (!osId)
        throw new Error('Can not query OS info');

    for (let prefix = osVersionId; prefix; prefix = getVersionPrefix(prefix))
        osIds.push(`${osId}:${prefix}`);

    osIds.push(osId);

    const osLike = GLib.get_os_info('ID_LIKE');

    if (osLike) {
        for (const like of osLike.split(' ')) {
            if (like)
                osIds.push(like);
        }
    }

    if (osIds.includes('ubuntu') && !osIds.includes('debian'))
        osIds.push('debian');

    return osIds;
}

/**
 * The cached list of OS identifiers for package resolution.
 *
 * @type {string[]|undefined}
 */
let cachedOsIds;

/**
 * Get the cached list of OS identifiers for package resolution.
 *
 * @returns {string[]} The cached list of OS identifiers.
 */
function getOsIdsCached() {
    cachedOsIds ??= getOsIds();

    return cachedOsIds;
}

/**
 * @typedef TypelibInfo
 * Information about a typelib dependency - an object with the typelib file name
 * and an optional list of OS packages to install.
 *
 * @property {string} filename - The file name of the library.
 * @property {string[]|null} [packages] - The list of OS packages that need to be
 * installed to use this library.
 */

/**
 * @callback TypelibResolver
 * A function that resolves typelib package name(s) for the current distro.
 *
 * @returns {TypelibInfo} The typelib file name and an optional package list.
 */

/**
 * Resolve a typelib file name to package information based on the OS ID.
 * Iterates through the cached OS IDs and returns the first matching distro entry.
 *
 * @param {string} filename - The typelib filename to resolve.
 * @param {Partial<Record<string,string[]|null>>} distros - A mapping of OS IDs to package lists.
 * @returns {TypelibInfo} The typelib information with filename and optional packages.
 */
function resolveByOsId(filename, distros) {
    for (const osId of getOsIdsCached()) {
        const packages = distros[osId];

        if (packages !== undefined)
            return {packages, filename};
    }

    return {filename};
}

/**
 * Package definitions for GObject introspection typelibs.
 * Organized by namespace and version, each entry maps to a resolver function
 * that returns the appropriate package names for the current OS.
 *
 * @example Get the package name for Gtk 4.0 on the current OS
 * {@includeCode examples/gtk4-pkg-name.js#example}
 */
/* eslint-disable jsdoc/require-returns */
export const packages = {
    /**
     * Package definitions for libadwaita.
     *
     * @see https://gnome.pages.gitlab.gnome.org/libadwaita/
     */
    Adw: {
        /**
         * Resolve OS package(s) for `gi://Adw?version=1` import.
         *
         * @see https://gjs-docs.gnome.org/adw1~1/
         * @see https://gnome.pages.gitlab.gnome.org/libadwaita/doc/1-latest/
         */
        '1': () => resolveByOsId('Adw-1.typelib', {
            alpine: ['libadwaita'],
            arch: ['libadwaita'],
            debian: ['gir1.2-adw-1'],
            fedora: ['libadwaita'],
            suse: ['typelib-1_0-Adw-1'],
        }),
    },
    /**
     * Package definitions for GDK.
     *
     * @see https://www.gtk.org/
     */
    Gdk: {
        /**
         * Resolve OS package(s) for `gi://Gdk?version=3.0` import.
         *
         * @see https://gjs-docs.gnome.org/gdk30~3.0/
         * @see https://docs.gtk.org/gdk3/
         */
        '3.0': () => resolveByOsId('Gdk-3.0.typelib', {
            alpine: ['gtk+3.0'],
            arch: ['gtk3'],
            debian: ['gir1.2-gtk-3.0'],
            fedora: ['gtk3'],
            suse: ['typelib-1_0-Gtk-3_0'],
        }),
        /**
         * Resolve OS package(s) for `gi://Gdk?version=4.0` import.
         *
         * @see https://gjs-docs.gnome.org/gdk40~4.0/
         * @see https://docs.gtk.org/gdk4/
         */
        '4.0': () => resolveByOsId('Gdk-4.0.typelib', {
            alpine: ['gtk4.0'],
            arch: ['gtk4'],
            debian: ['gir1.2-gtk-4.0'],
            fedora: ['gtk4'],
            suse: ['typelib-1_0-Gtk-4_0'],
        }),
    },
    /**
     * Package definitions for GTK.
     *
     * @see https://www.gtk.org/
     */
    Gtk: {
        /**
         * Resolve OS package(s) for `gi://Gtk?version=3.0` import.
         *
         * @see https://gjs-docs.gnome.org/gtk30~3.0/
         * @see https://docs.gtk.org/gtk3/
         */
        '3.0': () => resolveByOsId('Gtk-3.0.typelib', {
            alpine: ['gtk+3.0'],
            arch: ['gtk3'],
            debian: ['gir1.2-gtk-3.0'],
            fedora: ['gtk3'],
            suse: ['typelib-1_0-Gtk-3_0'],
        }),
        /**
         * Resolve OS package(s) for `gi://Gtk?version=4.0` import.
         *
         * @see https://gjs-docs.gnome.org/gtk40~4.0/
         * @see https://docs.gtk.org/gtk4/
         */
        '4.0': () => resolveByOsId('Gtk-4.0.typelib', {
            alpine: ['gtk4.0'],
            arch: ['gtk4'],
            debian: ['gir1.2-gtk-4.0'],
            fedora: ['gtk4'],
            suse: ['typelib-1_0-Gtk-4_0'],
        }),
    },
    /**
     * Package definitions for libhandy.
     *
     * @see https://gnome.pages.gitlab.gnome.org/libhandy/
     */
    Handy: {
        /**
         * Resolve OS package(s) for `gi://Handy?version=1` import.
         *
         * @see https://gjs-docs.gnome.org/handy1~1/
         * @see https://gnome.pages.gitlab.gnome.org/libhandy/doc/1-latest/
         */
        '1': () => resolveByOsId('Handy-1.typelib', {
            alpine: ['libhandy1'],
            arch: ['libhandy'],
            debian: ['gir1.2-handy-1'],
            fedora: ['libhandy'],
            suse: ['typelib-1_0-Handy-1_0'],
        }),
    },
    /**
     * Package definitions for Cairo.
     *
     * @see https://www.cairographics.org/
     */
    cairo: {
        /**
         * Resolve OS package(s) for `gi://cairo?version=1.0` import.
         *
         * @see https://gjs-docs.gnome.org/cairo10~1.0/
         * @see https://www.cairographics.org/manual/
         */
        '1.0': () => resolveByOsId('cairo-1.0.typelib', {
            alpine: ['gobject-introspection'],
            arch: ['gobject-introspection-runtime'],
            debian: ['gir1.2-freedesktop'],
            fedora: ['gobject-introspection'],
            suse: ['girepository-1_0'],
        }),
    },
    /**
     * Package definitions for Pango.
     *
     * @see https://www.pango.org/
     */
    Pango: {
        /**
         * Resolve OS package(s) for `gi://Pango?version=1.0` import.
         *
         * @see https://gjs-docs.gnome.org/pango10~1.0/
         * @see https://docs.gtk.org/Pango/
         */
        '1.0': () => resolveByOsId('Pango-1.0.typelib', {
            alpine: ['pango'],
            arch: ['pango'],
            debian: ['gir1.2-pango-1.0'],
            fedora: ['pango'],
            suse: ['typelib-1_0-Pango-1_0'],
        }),
    },
    /**
     * Package definitions for VTE.
     *
     * @see https://gnome.pages.gitlab.gnome.org/vte/
     */
    Vte: {
        /**
         * Resolve OS package(s) for `gi://Vte?version=2.91` import.
         *
         * @see https://gjs-docs.gnome.org/vte291~2.91/
         * @see https://gnome.pages.gitlab.gnome.org/vte/gtk3/
         */
        '2.91': () => resolveByOsId('Vte-2.91.typelib', {
            alpine: ['vte3'],
            arch: ['vte3'],
            debian: ['gir1.2-vte-2.91'],
            fedora: ['vte291'],
            suse: ['typelib-1_0-Vte-2_91'],
        }),
        /**
         * Resolve OS package(s) for `gi://Vte?version=3.91` import.
         *
         * @see https://gjs-docs.gnome.org/vte391~3.91/
         * @see https://gnome.pages.gitlab.gnome.org/vte/gtk4/
         */
        '3.91': () => resolveByOsId('Vte-3.91.typelib', {
            alpine: ['vte3-gtk4'],
            arch: ['vte4'],
            debian: ['gir1.2-vte-3.91'],
            fedora: ['vte291-gtk4'],
            suse: ['typelib-1_0-Vte-3_91'],
        }),
    },
    /**
     * Package definitions for GioUnix.
     *
     * @see https://gitlab.gnome.org/GNOME/glib/
     */
    GioUnix: {
        /**
         * Resolve OS package(s) for `gi://GioUnix?version=2.0` import.
         *
         * @see https://gjs-docs.gnome.org/giounix20~2.0/
         * @see https://docs.gtk.org/gio/
         */
        '2.0': () => resolveByOsId('GioUnix-2.0.typelib', {
            alpine: ['glib'],
            arch: ['glib2'],
            debian: ['gir1.2-glib-2.0'],
            fedora: ['glib2'],
            suse: ['typelib-1_0-Gio-2_0'],
        }),
    },
    /**
     * Package definitions for GLibUnix.
     *
     * @see https://gitlab.gnome.org/GNOME/glib/
     */
    GLibUnix: {
        /**
         * Resolve OS package(s) for `gi://GLibUnix?version=2.0` import.
         *
         * @see https://gjs-docs.gnome.org/glibunix20~2.0/
         * @see https://docs.gtk.org/glib/
         */
        '2.0': () => resolveByOsId('GLibUnix-2.0.typelib', {
            alpine: ['glib'],
            arch: ['glib2'],
            debian: ['gir1.2-glib-2.0'],
            fedora: ['glib2'],
            suse: ['typelib-1_0-GLibUnix-2_0'],
        }),
    },
    /**
     * Package definitions for Template-GLib.
     *
     * @see https://gitlab.gnome.org/GNOME/template-glib
     */
    Template: {
        /**
         * Resolve OS package(s) for `gi://Template?version=1.0` import.
         *
         * @see https://gnome.pages.gitlab.gnome.org/template-glib/template-glib-1.0/
         */
        '1.0': () => resolveByOsId('Template-1.0.typelib', {
            alpine: ['template-glib'],
            arch: ['template-glib'],
            debian: ['gir1.2-template-1.0'],
            fedora: ['template-glib'],
            rhel: null,
            suse: ['typelib-1_0-Template-1_0'],
        }),
    },
};
/* eslint-enable jsdoc/require-returns */

/**
 * An error thrown when GObject typelibs are missing.
 * This error is thrown by {@link require} when one or more typelibs cannot be
 * loaded and their corresponding packages or files are identified as missing.
 */
export class MissingDependencies extends Error {
    /**
     * The set of missing package names.
     *
     * @type {Set<string>}
     */
    packages;

    /**
     * The error name.
     *
     * @type {string}
     * @override
     */
    name;

    /**
     * The set of missing typelib filenames.
     *
     * @type {Set<string>}
     */
    files;

    /**
     * Create a MissingDependencies error.
     *
     * @param {Set<string>} pkgs - Missing package names.
     * @param {Set<string>} files - Missing typelib filenames.
     */
    constructor(pkgs, files) {
        const msgParts = [];

        if (pkgs.size > 0)
            msgParts.push(`Missing packages: ${Array.from(pkgs).join(', ')}.`);

        if (files.size > 0)
            msgParts.push(`Missing files: ${Array.from(files).join(', ')}.`);

        super(msgParts.join(' '));

        this.name = 'MissingDependencies';
        this.packages = pkgs;
        this.files = files;
    }
};

/* eslint-disable jsdoc/reject-any-type */
/**
 * Import multiple GObject libraries and return the imported modules.
 *
 * @param {Partial<Record<string, string>>} versions - An object with
 * namespaces as keys and versions as values.
 * @returns {Partial<Record<string, any>>} Imported modules.
 * @throws {MissingDependencies} If a known library is not installed, see
 * {@link MissingDependencies}.
 * @throws {Error} If an unknown library is requested.
 *
 * @example Import Template-GLib or ask the user to install packages
 * {@includeCode examples/require-template.js#example}
 */
export function require(versions) {
    /** @type {Partial<Record<string, any>>} */
    const found = {};
    /** @type {Set<string>} */
    const missingPackages = new Set();
    /** @type {Set<string>} */
    const missingFiles = new Set();

    for (const [namespace, version] of Object.entries(versions)) {
        if (typeof version !== 'string')
            throw new Error(`Version for namespace ${namespace} is not a string`);

        /** @type {Partial<Record<string, Partial<Record<string, TypelibResolver>>>>} */
        const resolvers = packages;
        const resolver = resolvers[namespace]?.[version];

        if (!resolver) {
            throw new Error([
                `No definition for namespace ${namespace}, version ${version} found.`,
                'If you use gjs-typelib-installer as Meson subproject,',
                'try removing the build directory and restarting the build from scratch',
            ].join(' '));
        }

        try {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            found[namespace] = Gi.require(namespace, version);
        } catch (error) {
            if (!(error instanceof Error))
                throw error;

            if (!error.message.includes(`Requiring ${namespace}, version ${version}:`))
                throw error;

            const {packages: pkgs, filename} = resolver();

            if (pkgs) {
                for (const pkg of pkgs)
                    missingPackages.add(pkg);
            } else {
                missingFiles.add(filename);
            }
        }
    }

    if (missingPackages.size > 0 || missingFiles.size > 0)
        throw new MissingDependencies(missingPackages, missingFiles);

    return found;
}
/* eslint-enable jsdoc/reject-any-type */

/**
 * Quote and join command line arguments for shell execution.
 *
 * @param {Iterable<string>|Array<string>} argv - Command line arguments.
 * @returns {string} The shell-quoted and joined command string.
 */
function shellJoin(argv) {
    if (!Array.isArray(argv))
        return shellJoin(Array.from(argv));

    return argv.map(arg => GLib.shell_quote(arg)).join(' ');
}

/**
 * A Promise wrapper for Gio.Subprocess.wait_check_async(), without relying on
 * Gio._promisify().
 *
 * @param {Gio.Subprocess} subprocess - The subprocess to wait for.
 * @param {Gio.Cancellable | null} cancellable - The cancellable object or null.
 * @returns {Promise<void>}
 */
function waitCheck(subprocess, cancellable) {
    return new Promise((resolve, reject) => {
        subprocess.wait_check_async(cancellable, (source, result) => {
            try {
                Gio.Subprocess.prototype.wait_check_finish.call(source, result);
                resolve();
            } catch (error) {
                // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
                reject(error);
            }
        });
    });
}

/**
 * A Promise wrapper for Gio.Subprocess.communicate_utf8_async(), without relying on
 * Gio._promisify().
 *
 * @param {Gio.Subprocess} subprocess - The subprocess to communicate with.
 * @param {string | null} stdinBuf - The data to send to stdin or null.
 * @param {Gio.Cancellable | null} cancellable - Optional cancellable for aborting the operation.
 * @returns {Promise<[string, string | null]>} - Stdout and nullable stderr as [stdout, stderr].
 */
function communicateUtf8(subprocess, stdinBuf, cancellable) {
    return new Promise((resolve, reject) => {
        subprocess.communicate_utf8_async(stdinBuf, cancellable, (source, result) => {
            try {
                const [, stdout, stderr] =
                    Gio.Subprocess.prototype.communicate_utf8_finish.call(source, result);

                resolve([stdout, stderr]);
            } catch (error) {
                // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
                reject(error);
            }
        });
    });
}

/**
 * Spawn a subprocess, wait for it to terminate, and get its stdout as a string.
 *
 * @param {string[]} argv - The command line.
 * @param {Gio.Cancellable|null} cancellable - Optional cancellable for aborting the operation.
 * @returns {Promise<string>} The subprocess stdout as a string.
 */
async function getSubprocessOutput(argv, cancellable = null) {
    cancellable?.set_error_if_cancelled();

    const launcher = Gio.SubprocessLauncher.new(Gio.SubprocessFlags.STDOUT_PIPE);

    launcher.setenv('LC_ALL', 'C.UTF-8', true);

    const subprocess = launcher.spawnv(argv);

    try {
        const [stdout] = await communicateUtf8(subprocess, null, cancellable);

        await waitCheck(subprocess, cancellable);

        return stdout;
    } finally {
        if (subprocess.get_identifier())
            subprocess.force_exit();
    }
}

/**
 * Parse the JSON output from the 'pkgcli --json backend' command.
 * Extracts and validates the roles array from the JSON response.
 *
 * @param {string} stdout - The output of 'pkgcli --json backend'.
 * @returns {unknown[]} The roles as an array.
 */
function parsePkgCliRoles(stdout) {
    const json = /** @type {unknown} */ (JSON.parse(stdout));

    if (!json || typeof json !== 'object')
        throw new Error(`Expected output to contain a JSON object: ${stdout}`);

    if (!('roles' in json))
        throw new Error(`Expected output to contain 'roles' key: ${stdout}`);

    const {roles} = json;

    if (typeof roles === 'string')
        return roles.split(';');

    if (Array.isArray(roles))
        return roles;

    throw new Error(`Expected 'roles' to be a string or an array: ${stdout}`);
}

/**
 * @callback InstallCommandResolver
 * A function that, given a list of packages, generates the installation command.
 *
 * @param {Iterable<string>} pkgs - The list of package names to install.
 * @returns {string[]} The command line, as an argument list (argv).
 */

/**
 * Finds the command to install OS packages using PackageKit.
 * Checks for the pkgcli and pkcon utilities, returning a function that generates
 * the appropriate installation command with cache refresh if supported.
 *
 * @param {Gio.Cancellable|null} cancellable - Optional cancellable for
 * aborting the operation.
 * @returns {Promise<InstallCommandResolver|null>} A function that generates
 * the command line, or null if no working PackageKit CLI is found.
 */
async function findPackageKitInstallCommand(cancellable = null) {
    cancellable?.set_error_if_cancelled();

    const pkgcli = GLib.find_program_in_path('pkgcli');

    if (pkgcli) {
        const argv = [pkgcli, '--json', 'backend'];

        try {
            const stdout = await getSubprocessOutput(argv, cancellable);
            const roles = parsePkgCliRoles(stdout);

            if (roles.includes('install-packages')) {
                if (roles.includes('refresh-cache')) {
                    return pkgs => ['sh', '-c', [
                        shellJoin([pkgcli, 'refresh', 'force']),
                        shellJoin(['exec', pkgcli, 'install', ...pkgs]),
                    ].join(' && ')];
                } else {
                    return pkgs => [pkgcli, 'install', ...pkgs];
                }
            } else {
                console.warn(
                    "%s output doesn't include 'install-packages':",
                    shellJoin(argv),
                    stdout
                );
            }
        } catch (ex) {
            if (ex instanceof GLib.Error &&
                ex.matches(Gio.io_error_quark(), Gio.IOErrorEnum.CANCELLED))
                throw ex;

            console.warn("%s doesn't seem to work:", shellJoin(argv), ex);
        }
    }

    const pkcon = GLib.find_program_in_path('pkcon');

    if (pkcon) {
        const argv = [pkcon, '--plain', 'get-roles'];

        try {
            const stdout = await getSubprocessOutput(argv, cancellable);
            const roles = stdout.split('\n');

            if (roles.includes('install-packages')) {
                if (roles.includes('refresh-cache')) {
                    return pkgs => ['sh', '-c', [
                        shellJoin([pkcon, 'refresh', 'force']),
                        shellJoin(['exec', pkcon, 'install', ...pkgs]),
                    ].join(' && ')];
                } else {
                    return pkgs => [pkcon, 'install', ...pkgs];
                }
            } else {
                console.warn(
                    "%s output doesn't include 'install-packages':",
                    shellJoin(argv),
                    stdout
                );
            }
        } catch (ex) {
            if (ex instanceof GLib.Error &&
                ex.matches(Gio.io_error_quark(), Gio.IOErrorEnum.CANCELLED))
                throw ex;

            console.warn("%s doesn't seem to work:", shellJoin(argv), ex);
        }
    }

    return null;
}

/**
 * Finds the command to install OS packages. Prefers PackageKit pkgcli/pkcon
 * when available. Falls back to native package managers with pkexec.
 *
 * @param {Gio.Cancellable|null} cancellable - Optional cancellable
 * for aborting the operation.
 * @returns {Promise<InstallCommandResolver|null>} A function that generates
 * the command line, or null if no suitable installation method is found.
 */
export async function findInstallCommand(cancellable = null) {
    cancellable?.set_error_if_cancelled();

    const osIds = getOsIdsCached();

    // PackageKit seems to be broken on openSUSE, at least within GNOME session
    if (!osIds.includes('suse')) {
        const packageKit = await findPackageKitInstallCommand(cancellable);

        if (packageKit)
            return packageKit;
    }

    const pkexec = GLib.find_program_in_path('pkexec');

    if (!pkexec)
        return null;

    for (const os of osIds) {
        if (os === 'alpine') {
            const apk = GLib.find_program_in_path('apk');

            if (apk)
                return pkgs => [pkexec, apk, '-U', 'add', ...pkgs];
        } else if (os === 'arch') {
            const pacman = GLib.find_program_in_path('pacman');

            if (pacman)
                return pkgs => [pkexec, pacman, '-Sy', ...pkgs];
        } else if (os === 'debian') {
            const apt = GLib.find_program_in_path('apt') ?? GLib.find_program_in_path('apt-get');

            if (apt) {
                return pkgs => ['sh', '-c', [
                    shellJoin([pkexec, apt, 'update']),
                    shellJoin(['exec', pkexec, apt, 'install', ...pkgs]),
                ].join(' && ')];
            }
        } else if (os === 'fedora') {
            const yum = GLib.find_program_in_path('dnf') ?? GLib.find_program_in_path('yum');

            if (yum)
                return pkgs => [pkexec, yum, 'install', ...pkgs];
        } else if (os === 'suse') {
            const zypper = GLib.find_program_in_path('zypper');

            if (zypper)
                return pkgs => [pkexec, zypper, 'install', ...pkgs];
        }
    }

    return null;
}

/**
 * @callback TerminalCommandResolver
 * A function that, given a list of arguments, generates the command line
 * to run the specified command in a terminal emulator.
 *
 * @param {Iterable<string>} argv - The command line arguments to run in a terminal.
 * @returns {string[]} The command line, as an argument list (argv).
 */

/**
 * Finds a terminal emulator to run commands in.
 * Checks for GNOME Console (kgx), gnome-terminal, and xdg-terminal-exec in order.
 *
 * @param {Gio.Cancellable|null} cancellable - Optional cancellable for aborting the operation.
 * @returns {Promise<TerminalCommandResolver|null>} A function that generates
 * the command line, or null if no suitable terminal is found.
 *
 * @example "Hello, World!" in a new terminal
 * {@includeCode examples/terminal-hello.js#example}
 */
// eslint-disable-next-line @typescript-eslint/require-await
export async function findTerminalCommand(cancellable = null) {
    cancellable?.set_error_if_cancelled();

    const kgx = GLib.find_program_in_path('kgx');

    if (kgx)
        return argv => [kgx, `--command=${shellJoin(argv)}`];

    const gnomeTerminal = GLib.find_program_in_path('gnome-terminal');

    if (gnomeTerminal)
        return argv => [gnomeTerminal, '--', ...argv];

    const xdgTerminalExec = GLib.find_program_in_path('xdg-terminal-exec');

    if (xdgTerminalExec)
        return argv => [xdgTerminalExec, ...argv];

    return null;
}

/**
 * Finds the command to install OS packages. Prefers the PackageKit CLI when
 * available. Wraps the command to launch it in a terminal emulator.
 * Combines the results of findTerminalCommand and findInstallCommand to create
 * a complete installation command that runs in a terminal.
 *
 * @param {Gio.Cancellable|null} cancellable - Optional cancellable for aborting the operation.
 * @returns {Promise<InstallCommandResolver|null>} A function that,
 * given the list of packages, generates the installation command,
 * wrapped for terminal execution, or null if no terminal or install command is found.
 *
 * @example Install Template-GLib package in a separate terminal window
 * {@includeCode examples/install-template.js#example}
 */
export async function findTerminalInstallCommand(cancellable = null) {
    cancellable?.set_error_if_cancelled();

    const terminalCommand = await findTerminalCommand(cancellable);

    if (!terminalCommand)
        return null;

    const installCommand = await findInstallCommand(cancellable);

    if (!installCommand)
        return null;

    return pkgs => terminalCommand(installCommand(pkgs));
}
