#include "sfov.h"

#include <fstream>
#include <ranges>

#include "errors.h"
#include "utils.h"

namespace mb::sfov {

MFOVSize Offsets::mfov_size(const double sfov_width_nm,
                            const double sfov_height_nm) const noexcept {
  double min_y, max_y;
  double min_x = min_y = std::numeric_limits<double>::max();
  double max_x = max_y = std::numeric_limits<double>::lowest();

  for (const auto [x_nm, y_nm] : offsets) {
    if (x_nm < min_x) {
      min_x = x_nm;
    }
    if (x_nm > max_x) {
      max_x = x_nm;
    }

    if (y_nm < min_y) {
      min_y = y_nm;
    }
    if (y_nm > max_y) {
      max_y = y_nm;
    }
  }

  return {std::abs(max_x - min_x) + sfov_width_nm,
          std::abs(max_y - min_y) + sfov_height_nm};
}

Offsets Offsets::parse(std::istream&& input) {
  std::vector<Offset> offsets(91);

  for (std::string line; std::getline(input, line);) {
    const std::string_view view(line);
    auto items = std::views::split(view, '\t');
    auto it = items.begin();

    if (it == items.end()) {
      continue;
    }

    unsigned short no;

    if (from_string_view({(*it).begin(), (*it).end()}, no).ec != std::errc{}) {
      continue;
    }

    if (no == 0 || no > 91) {
      continue;
    }

    if (++it == items.end()) {
      continue;
    }

    double x_nm;

    if (from_string_view({(*it).begin(), (*it).end()}, x_nm).ec !=
        std::errc{}) {
      continue;
    }

    if (++it == items.end()) {
      continue;
    }

    double y_nm;

    if (from_string_view({(*it).begin(), (*it).end()}, y_nm).ec !=
        std::errc{}) {
      continue;
    }

    offsets[no - 1] = {x_nm, y_nm};
  }

  return Offsets(std::move(offsets));
}

Offsets load_relative_sfov_coordinates_file(const std::filesystem::path& path) {
  std::ifstream file(path);

  if (file.fail()) {
    throw file_error(path, "cannot open file", errno);
  }

  file.exceptions(std::ifstream::badbit);

  try {
    return Offsets::parse(std::move(file));
  } catch (const std::exception& e) {
    throw file_error(path, "cannot parse file", e);
  }
}

} // namespace mb::sfov
