# 机器学习 P1：配套实验

对应文章：《从线性回归到二分类：机器学习与 PyTorch 入门记录》。

## 目录

- `code/linear_regression_demo.py`：线性回归、批次大小与损失曲线。
- `code/binary_classification_demo.py`：二分类、阈值指标、ROC 与 Sigmoid。
- `images/`：文章配图，也是脚本的图片输出目录。

## 运行

解压后保留 `code/` 与 `images/` 同级的目录结构，在本目录运行：

```bash
python -m pip install torch matplotlib
python code/linear_regression_demo.py
python code/binary_classification_demo.py
```

文章记录的实验环境为 Python 3.12.14、PyTorch 2.14.1、Matplotlib 3.11.2；其他环境的结果可能存在细微数值差异。该下载包未在网站构建时运行 Python 实验。

脚本使用教学模拟数据，在 CPU 上训练；运行后会更新 `images/` 下的对应配图并显示图窗。请在本地 Python 环境运行，浏览器中的文章页面不会执行这些脚本。
