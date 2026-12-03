#pragma once

#include <filesystem>
#include <vector>

namespace mb::idw {

struct ChipArray {
  unsigned short x;
  unsigned short y;
};

struct ChipPitch {
  unsigned int x_nm;
  unsigned int y_nm;
};

struct MapOffset {
  int x_nm;
  int y_nm;
};

struct MapOrigin {
  short x;
  short y;
};

class IDW final {
public:
  [[nodiscard]] IDW(const unsigned int wafer_size_nm,
                    const ChipArray chip_array, const ChipPitch& chip_pitch,
                    const MapOffset& map_offset, const MapOrigin map_origin,
                    std::vector<std::string> chip_existences) noexcept
      : wafer_size_nm(wafer_size_nm), chip_array(chip_array),
        chip_pitch(chip_pitch), map_offset(map_offset), map_origin(map_origin),
        chip_existences_(std::move(chip_existences)) {}
  [[nodiscard]] IDW(IDW&& other) noexcept = default;

  IDW(const IDW& other) = delete;
  IDW& operator=(const IDW& other) = delete;
  IDW& operator=(IDW&& other) noexcept = delete;

  const unsigned int wafer_size_nm;
  const ChipArray chip_array;
  const ChipPitch chip_pitch;
  const MapOffset map_offset;
  const MapOrigin map_origin;

  [[nodiscard]] const std::vector<std::string>&
  chip_existences() const noexcept {
    return chip_existences_;
  }

  [[nodiscard]] static IDW parse(std::istream&& input);

private:
  std::vector<std::string> chip_existences_;
};

[[nodiscard]] IDW load_file(const std::filesystem::path& path);

} // namespace mb::idw
