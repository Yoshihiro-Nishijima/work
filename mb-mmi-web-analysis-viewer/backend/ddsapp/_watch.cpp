#include <sys/inotify.h>

#include <nanobind/nanobind.h>
#include <nanobind/stl/filesystem.h>

namespace nb = nanobind;

namespace {

enum class EventType {
  ADD,
  DELETE,
  MODIFY,
  OVERFLOW,
};

enum class Directory {
  DESIGN,
  DATA,
  NONE,
};

struct Event {
  const EventType type;
  const Directory directory;
  const nb::str name;
};

class DesignInotify {
public:
  DesignInotify(int fd, int design_wd) noexcept
      : fd(fd), design_wd(design_wd) {}
  DesignInotify(DesignInotify&& other) noexcept
      : fd(other.fd), design_wd(other.design_wd) {
    other.fd = -1;
  };
  ~DesignInotify() noexcept { close(); }
  void close() noexcept;
  [[nodiscard]] int fileno() const;
  [[nodiscard]] nb::list read_nonblock() const;

private:
  int fd;
  const int design_wd;
};

void DesignInotify::close() noexcept {
  if (fd != -1) {
    ::close(fd);
    fd = -1;
  }
}

int DesignInotify::fileno() const {
  if (fd == -1) {
    throw nb::value_error("I/O operation on closed file");
  }

  return fd;
}

nb::list DesignInotify::read_nonblock() const {
  char buf[4096] __attribute__((aligned(__alignof__(struct inotify_event))));
  const struct inotify_event* event;
  nb::list events;

  for (;;) {
    const ssize_t n = read(fd, buf, sizeof(buf));

    if (n == -1) {
      if (errno == EAGAIN) {
        return events;
      }

      PyErr_SetFromErrno(PyExc_OSError);
      throw nb::python_error();
    }

    for (const char* ptr = buf; ptr < buf + n;
         ptr += sizeof(struct inotify_event) + event->len) {
      event = reinterpret_cast<const inotify_event*>(ptr);

      if (event->mask & IN_UNMOUNT) {
        throw nb::value_error(
            "Filesystem containing watched directory was unmounted");
      }

      if (event->mask & IN_IGNORED) {
        throw nb::value_error("Watched directory was removed");
      }

      if (event->mask & IN_ISDIR) {
        continue;
      }

      if (event->wd == -1) { // IN_Q_OVERFLOW
        events.append(Event{
            EventType::OVERFLOW,
            Directory::NONE,
            nb::str(),
        });

        continue;
      }

      const size_t len = strlen(event->name);

      Directory directory;

      if (event->wd == design_wd) { // design
        if (len < 6) {
          continue;
        }

        if (event->name[0] == '.') {
          continue;
        }

        if (strcmp(event->name + len - 5, ".info") != 0) {
          continue;
        }

        directory = Directory::DESIGN;
      } else { // data
        if (len < 5) {
          continue;
        }

        if (event->name[0] == '.') {
          continue;
        }

        const char* const s = event->name + len - 4;

        if (strcmp(s, ".gds") != 0 && strcmp(s, ".oas") != 0) {
          continue;
        }

        directory = Directory::DATA;
      }

      events.append(Event{
          event->mask & IN_MODIFY                   ? EventType::MODIFY
          : event->mask & (IN_CREATE | IN_MOVED_TO) ? EventType::ADD
                                                    : EventType::DELETE,
          directory,
          nb::steal<nb::str>(PyUnicode_DecodeFSDefaultAndSize(
              event->name, static_cast<Py_ssize_t>(len))),
      });
    }
  }
}

DesignInotify create_design_inotify(const std::filesystem::path& design_dir,
                                    const std::filesystem::path& data_dir) {
  int fd;
  int design_wd;
  int data_wd = -1;

  {
    nb::gil_scoped_release release;

    fd = inotify_init1(IN_NONBLOCK | IN_CLOEXEC);

    if (fd != -1) {
      design_wd = inotify_add_watch(
          fd, design_dir.c_str(), IN_MODIFY | IN_DELETE | IN_MOVE | IN_ONLYDIR);

      if (design_wd != -1) {
        data_wd = inotify_add_watch(
            fd, data_dir.c_str(), IN_CREATE | IN_DELETE | IN_MOVE | IN_ONLYDIR);
      }
    }
  }

  if (fd == -1) {
    PyErr_SetFromErrno(PyExc_OSError);
    throw nb::python_error();
  }

  if (design_wd == -1) {
    PyErr_SetFromErrnoWithFilenameObject(
        PyExc_OSError, PyUnicode_DecodeFSDefault(design_dir.c_str()));
    close(fd);
    throw nb::python_error();
  }

  if (data_wd == -1) {
    PyErr_SetFromErrnoWithFilenameObject(
        PyExc_OSError, PyUnicode_DecodeFSDefault(data_dir.c_str()));
    close(fd);
    throw nb::python_error();
  }

  return {fd, design_wd};
}

NB_MODULE(_watch, m) {
  nb::enum_<EventType>(m, "EventType")
      .value("ADD", EventType::ADD)
      .value("DELETE", EventType::DELETE)
      .value("MODIFY", EventType::MODIFY)
      .value("OVERFLOW", EventType::OVERFLOW);

  nb::enum_<Directory>(m, "Directory")
      .value("DESIGN", Directory::DESIGN)
      .value("DATA", Directory::DATA);

  nb::class_<Event>(m, "Event")
      .def(nb::init<EventType, Directory, nb::str>())
      .def_ro("type", &Event::type)
      .def_ro("directory", &Event::directory)
      .def_ro("name", &Event::name);

  nb::class_<DesignInotify>(m, "DesignInotify")
      .def("close", &DesignInotify::close)
      .def("fileno", &DesignInotify::fileno)
      .def("read_nonblock", &DesignInotify::read_nonblock);

  m.def("create_design_inotify", &create_design_inotify);
}

} // namespace
