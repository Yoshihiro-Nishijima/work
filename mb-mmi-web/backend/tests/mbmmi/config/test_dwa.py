from os.path import join

from mbmmi.config.dwa import loadfile

dwa_text = """
program = "DMS"
version = "1.01"
timeout_read_img = 100.0
matching_ls = 5
alignment = 2
dwa_type = 13

[ADR]
max_num_defects = 100
invalid_size = 100

[ADC]
unknown_dist_threshold = 0.991
unknown_independency_threshold = 0.002

["Trainable D2DB"]
divide_size = 1024
margin = 64
erosion_size = 2
mat_method = 1
max_scale_defect_score = 5
torelance_mode = 1

[D2D]
shading_mode = 7
shading_kernel_size = 32
abcc_mode = 1
pattern_size_correction = 0
max_scale_defect_score = 128
unknown_threshold = 0.5
mode_smooth = 2
match_area = 0
global_matching_sampling_rate = 4
global_matching_division_count = 8
block_maching_range = -1
block_matching_division_count = -1
"""


def test_loadfile(tmp_path):
    dwa_path = join(tmp_path, "dwa.toml")
    with open(dwa_path, "w") as f:
        f.write(dwa_text)
    dwa = loadfile(dwa_path)

    assert dwa.program == "DMS"
    assert dwa.adc.unknown_dist_threshold == 0.991
    assert dwa.adc.unknown_independency_threshold == 0.002


def test_loadfile_os_error(tmp_path):
    dwa_path = join(tmp_path, "dwa.toml")
    dwa = loadfile(dwa_path)

    assert dwa.program == "mmi/engine/Bin/DMS"
    assert dwa.adc.unknown_dist_threshold == 0.99
    assert dwa.adc.unknown_independency_threshold == 0.001
